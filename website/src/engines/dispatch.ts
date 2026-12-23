import type { VehicleType } from "../contract/schemas";
import { detourM, haversineM, type LngLat } from "./geo";

export type DispatchOrder = { id: string; pickup: LngLat; dropoff: LngLat; weightKg: number; vehicle: VehicleType; country: string; codMinor: number };
export type DispatchDriver = {
  id: string; name?: string; position: LngLat; country: string; vehicle: VehicleType; capacityKg: number; loadKg: number; activeOrders: number;
  maxOrders: number; online: boolean; verified: boolean; reliability: number; idleMinutes: number; cashHeldMinor: number; cashLimitMinor: number;
  nextStop?: LngLat | null; excluded?: boolean;
};
export type Blocker = "offline" | "unverified" | "wrong_zone" | "vehicle_too_small" | "over_capacity" | "too_many_orders" | "cash_limit" | "too_far" | "already_declined";
export type Reason = { key: "distance" | "load" | "route_fit" | "reliability" | "fairness"; score: number; weight: number; points: number; detail: number };
export type Ranked = { driverId: string; score: number; toPickupM: number; reasons: Reason[] };
export type Rejected = { driverId: string; blockers: Blocker[] };

export const WEIGHTS = { distance: 40, load: 15, route_fit: 20, reliability: 15, fairness: 10 } as const;
export const MAX_PICKUP_M = 25_000;
const RANK: Record<VehicleType, number> = { bike: 0, car: 1, van: 2 };
const clamp = (n: number) => Math.max(0, Math.min(1, n));

export function blockersFor(o: DispatchOrder, d: DispatchDriver): Blocker[] {
  const b: Blocker[] = [];
  if (!d.online) b.push("offline");
  if (!d.verified) b.push("unverified");
  if (d.country !== o.country) b.push("wrong_zone");
  else if (haversineM(d.position, o.pickup) > MAX_PICKUP_M) b.push("too_far");
  if (RANK[d.vehicle] < RANK[o.vehicle]) b.push("vehicle_too_small");
  if (d.loadKg + o.weightKg > d.capacityKg) b.push("over_capacity");
  if (d.activeOrders >= d.maxOrders) b.push("too_many_orders");
  if (o.codMinor > 0 && d.cashHeldMinor + o.codMinor > d.cashLimitMinor) b.push("cash_limit");
  if (d.excluded) b.push("already_declined");
  return b;
}

/** Score 0–100. Every component is kept so ops can read exactly why a driver ranked where they did. */
export function scoreDriver(o: DispatchOrder, d: DispatchDriver): Ranked {
  const toPickupM = haversineM(d.position, o.pickup);
  const detour = d.nextStop ? detourM(d.position, o.pickup, d.nextStop) : toPickupM;
  const parts: [Reason["key"], number, number][] = [
    ["distance", 1 - toPickupM / MAX_PICKUP_M, toPickupM],
    ["load", 1 - d.activeOrders / Math.max(1, d.maxOrders), d.activeOrders],
    ["route_fit", d.nextStop ? 1 - detour / 12_000 : 0.5, d.nextStop ? detour : 0],
    ["reliability", d.reliability / 1000, d.reliability],
    ["fairness", d.idleMinutes / 60, d.idleMinutes],
  ];
  const reasons = parts.map(([key, s, detail]) => {
    const score = clamp(s);
    return { key, score: Math.round(score * 1000) / 1000, weight: WEIGHTS[key], points: Math.round(score * WEIGHTS[key] * 10) / 10, detail: Math.round(detail) };
  });
  return { driverId: d.id, toPickupM, reasons, score: Math.round(reasons.reduce((a, r) => a + r.points, 0) * 10) / 10 };
}

export function rankDrivers(o: DispatchOrder, drivers: readonly DispatchDriver[]): { ranked: Ranked[]; rejected: Rejected[] } {
  const ranked: Ranked[] = [], rejected: Rejected[] = [];
  for (const d of drivers) {
    const blockers = blockersFor(o, d);
    if (blockers.length) rejected.push({ driverId: d.id, blockers });
    else ranked.push(scoreDriver(o, d));
  }
  ranked.sort((a, b) => b.score - a.score || a.toPickupM - b.toPickupM || a.driverId.localeCompare(b.driverId));
  return { ranked, rejected };
}

/** Assign many orders at once, updating load as it goes. Used by auto-dispatch and by the home-page game. */
export function assignBatch(orders: readonly DispatchOrder[], drivers: readonly DispatchDriver[]): { orderId: string; driverId: string | null; best?: Ranked }[] {
  const state = new Map(drivers.map((d) => [d.id, { ...d }]));
  const open = new Set(orders);
  const out = new Map<string, { orderId: string; driverId: string | null; best?: Ranked }>();
  while (open.size) {
    let pick: { o: DispatchOrder; r: Ranked } | null = null;
    for (const o of open) {
      const r = rankDrivers(o, [...state.values()]).ranked[0];
      if (!r) { out.set(o.id, { orderId: o.id, driverId: null }); open.delete(o); continue; }
      if (!pick || r.score > pick.r.score) pick = { o, r };
    }
    if (!pick) break;
    const d = state.get(pick.r.driverId)!;
    d.activeOrders += 1; d.loadKg += pick.o.weightKg; d.cashHeldMinor += pick.o.codMinor; d.idleMinutes = 0;
    d.nextStop ??= pick.o.dropoff;
    out.set(pick.o.id, { orderId: pick.o.id, driverId: d.id, best: pick.r });
    open.delete(pick.o);
  }
  return orders.map((o) => out.get(o.id)!);
}
