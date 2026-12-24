import "server-only";
import { and, asc, eq, gte, inArray, isNull, lt, lte, or, sql } from "drizzle-orm";
import type { OfferDTO, VehicleType } from "@/contract";
import { OPEN_STATUSES } from "@/contract";
import { MAX_PICKUP_M, rankDrivers, scoreDriver, type DispatchDriver, type DispatchOrder, type Ranked } from "@/engines/dispatch";
import { sequenceStops, type Stop } from "@/engines/routing";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { conflict, invalid, notFound, uid } from "../util";
import { publish } from "../bus";
import { audit, deliverWebhooks, notifyUsers, opsUserIds, publishOrder, SYSTEM, type Actor, type Conn, type OrderRow, type Tx } from "./core";
import { heldByDrivers } from "./finance";

export const OFFER_WINDOW_S = 30;
const LOADED = ["assigned", "picked_up", "in_transit", "out_for_delivery", "delivery_failed", "rescheduled", "returning"] as const;
const toOrder = (o: OrderRow): DispatchOrder => ({ id: o.id, pickup: [o.pickupLng, o.pickupLat], dropoff: [o.dropLng, o.dropLat], weightKg: o.weightG / 1000, vehicle: o.vehicle, country: o.countryCode, codMinor: o.codMinor });

/** Builds the live picture the pure engine needs. COD still on the road counts against the cash limit. */
async function candidates(db: Conn, o: OrderRow, only?: string): Promise<(DispatchDriver & { userId: string })[]> {
  const rows = await db.select({ d: s.drivers, name: s.users.name, v: s.vehicles }).from(s.drivers).innerJoin(s.users, eq(s.users.id, s.drivers.userId)).leftJoin(s.vehicles, and(eq(s.vehicles.driverId, s.drivers.id), eq(s.vehicles.active, true))).where(only ? eq(s.drivers.id, only) : and(eq(s.drivers.countryCode, o.countryCode), eq(s.users.disabled, false)));
  const ids = rows.map((r) => r.d.id); if (!ids.length) return [];
  const loads = await db.select({ id: s.orders.driverId, n: sql<string>`count(*)`, kg: sql<string>`sum(${s.orders.weightG})`, cod: sql<string>`sum(${s.orders.codMinor})` }).from(s.orders).where(and(inArray(s.orders.driverId, ids), inArray(s.orders.status, [...LOADED]))).groupBy(s.orders.driverId);
  const next = await db.select({ id: s.orders.driverId, seq: s.orders.stopSequence, st: s.orders.status, pl: s.orders.pickupLng, pa: s.orders.pickupLat, dl: s.orders.dropLng, da: s.orders.dropLat }).from(s.orders).where(and(inArray(s.orders.driverId, ids), inArray(s.orders.status, [...LOADED]))).orderBy(asc(s.orders.stopSequence));
  const held = await heldByDrivers(db, ids);
  const past = await db.select({ id: s.dispatchOffers.driverId, st: s.dispatchOffers.status }).from(s.dispatchOffers).where(and(eq(s.dispatchOffers.orderId, o.id), or(and(eq(s.dispatchOffers.status, "declined"), gte(s.dispatchOffers.createdAt, new Date(Date.now() - 15 * 60_000))), and(eq(s.dispatchOffers.status, "expired"), gte(s.dispatchOffers.createdAt, new Date(Date.now() - 3 * 60_000))))));
  const busy = new Set((await db.select({ id: s.dispatchOffers.driverId }).from(s.dispatchOffers).where(and(inArray(s.dispatchOffers.driverId, ids), eq(s.dispatchOffers.status, "pending")))).map((r) => r.id));
  return rows.map(({ d, name, v }) => {
    const l = loads.find((x) => x.id === d.id), n = next.find((x) => x.id === d.id);
    return { id: d.id, userId: d.userId, name, position: [d.lng ?? 0, d.lat ?? 0], country: d.countryCode, vehicle: v?.type ?? "bike", capacityKg: v?.capacityKg ?? 0, loadKg: Number(l?.kg ?? 0) / 1000, activeOrders: Number(l?.n ?? 0), maxOrders: d.maxOrders, online: d.online && d.lat != null, verified: d.status === "approved" && !!v, reliability: d.reliability, idleMinutes: d.idleSince ? Math.max(0, (Date.now() - d.idleSince.getTime()) / 60_000) : 0, cashHeldMinor: (held.get(d.id) ?? 0) + Number(l?.cod ?? 0), cashLimitMinor: d.cashLimitMinor, nextStop: n ? (n.st === "assigned" ? [n.pl, n.pa] : [n.dl, n.da]) : null, excluded: past.some((p) => p.id === d.id) || (!only && busy.has(d.id)) };
  });
}
export async function explain(orderId: string) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId)); if (!o) throw notFound("Order");
  const ds = await candidates(db, o), r = rankDrivers(toOrder(o), ds), name = (id: string) => ds.find((d) => d.id === id)?.name ?? "";
  const offers = await db.select().from(s.dispatchOffers).where(eq(s.dispatchOffers.orderId, orderId)).orderBy(asc(s.dispatchOffers.createdAt));
  return { ranked: r.ranked.map((x) => ({ ...x, name: name(x.driverId) })), rejected: r.rejected.map((x) => ({ ...x, name: name(x.driverId) })), offers: offers.map((x) => ({ id: x.id, driverId: x.driverId, name: name(x.driverId), status: x.status, score: x.score, reasons: x.reasons, manual: x.manual, at: x.createdAt.toISOString() })) };
}

/** Offer to the best remaining driver. With nobody left, the order returns to the queue and ops are told. */
export async function offerNext(orderId: string, actor: Actor = SYSTEM): Promise<{ offered: string | null }> {
  const db = await getDb();
  const r = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(s.orders).where(eq(s.orders.id, orderId)).for("update");
    if (!o) throw notFound("Order");
    if (!["confirmed", "offering"].includes(o.status)) return null;
    const [live] = await tx.select({ id: s.dispatchOffers.id }).from(s.dispatchOffers).where(and(eq(s.dispatchOffers.orderId, o.id), eq(s.dispatchOffers.status, "pending")));
    if (live) return null;
    const ds = await candidates(tx, o), best = rankDrivers(toOrder(o), ds).ranked[0];
    if (!best) {
      if (o.status === "confirmed") return { o, none: true as const, first: false };
      const [u] = await tx.update(s.orders).set({ status: "confirmed" }).where(eq(s.orders.id, o.id)).returning();
      await tx.insert(s.orderEvents).values({ id: uid("evt"), orderId: o.id, from: "offering", to: "confirmed", actor: actor.role, actorId: actor.userId, note: "No driver accepted" });
      return { o: u!, none: true as const, first: true };
    }
    const offer = await insertOffer(tx, o, best, false);
    let row = o;
    if (o.status === "confirmed") {
      [row] = (await tx.update(s.orders).set({ status: "offering" }).where(eq(s.orders.id, o.id)).returning()) as [OrderRow];
      await tx.insert(s.orderEvents).values({ id: uid("evt"), orderId: o.id, from: "confirmed", to: "offering", actor: actor.role, actorId: actor.userId });
    }
    return { o: row, none: false as const, offer, userId: ds.find((d) => d.id === best.driverId)!.userId };
  });
  if (!r) return { offered: null };
  if (!r.none || r.first) await publishOrder(r.o); // an order that is still waiting has no news for anyone
  if (r.none) { if (r.first) await notifyUsers(await opsUserIds(), { kind: "alert", orderId: r.o.id, ar: ["لا يوجد سائق متاح", r.o.code], en: ["No driver available", r.o.code] }); return { offered: null }; }
  await publish({ type: "offer", driverId: r.offer.driverId, offerId: r.offer.id, status: "pending", orderId });
  await notifyUsers([r.userId], { kind: "offer", orderId, ar: ["طلب جديد قريب منك", "افتح التطبيق للرد خلال 30 ثانية"], en: ["New order near you", "Open the app to answer within 30 seconds"] });
  return { offered: r.offer.driverId };
}
async function insertOffer(tx: Tx, o: OrderRow, best: Ranked, manual: boolean) {
  const [x] = await tx.insert(s.dispatchOffers).values({ id: uid("off"), orderId: o.id, driverId: best.driverId, score: best.score, reasons: best.reasons, toPickupM: best.toPickupM, manual, status: manual ? "accepted" : "pending", answeredAt: manual ? new Date() : null, expiresAt: new Date(Date.now() + OFFER_WINDOW_S * 1000) }).returning();
  return x!;
}

/** Row locks plus a partial unique index on accepted offers: two drivers can never win one order. */
export async function answerOffer(actor: Actor, driverId: string, offerId: string, accept: boolean) {
  const db = await getDb();
  const r = await db.transaction(async (tx) => {
    const [f] = await tx.select().from(s.dispatchOffers).where(and(eq(s.dispatchOffers.id, offerId), eq(s.dispatchOffers.driverId, driverId)));
    if (!f) throw notFound("Offer");
    const [o] = await tx.select().from(s.orders).where(eq(s.orders.id, f.orderId)).for("update");
    const [fresh] = await tx.select().from(s.dispatchOffers).where(eq(s.dispatchOffers.id, offerId)).for("update");
    if (!o || !fresh || fresh.status !== "pending") throw conflict("offer_closed", "This offer is no longer open");
    const now = new Date();
    if (fresh.expiresAt < now) throw conflict("offer_expired", "This offer has expired");
    await tx.update(s.dispatchOffers).set({ status: accept ? "accepted" : "declined", answeredAt: now }).where(eq(s.dispatchOffers.id, offerId));
    if (!accept) { await tx.update(s.drivers).set({ reliability: sql`greatest(0, ${s.drivers.reliability} - 3)` }).where(eq(s.drivers.id, driverId)); return { o, accepted: false }; }
    if (o.status !== "offering") throw conflict("order_taken", "This order is no longer available");
    const [u] = await tx.update(s.orders).set({ status: "assigned", driverId, assignedAt: now }).where(eq(s.orders.id, o.id)).returning();
    await tx.insert(s.orderEvents).values({ id: uid("evt"), orderId: o.id, from: "offering", to: "assigned", actorId: actor.userId, actor: actor.role });
    return { o: u!, accepted: true };
  });
  await publish({ type: "offer", driverId, offerId, status: r.accepted ? "accepted" : "declined", orderId: r.o.id });
  if (r.accepted) { await resequence(driverId); await publishOrder(r.o); } else await offerNext(r.o.id);
  return { orderId: r.o.id, accepted: r.accepted };
}

/** Manual override. Safety blockers still apply unless ops forces it, and the override is audited. */
export async function assignManually(actor: Actor, orderId: string, driverId: string, force = false) {
  const db = await getDb();
  const r = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(s.orders).where(eq(s.orders.id, orderId)).for("update");
    if (!o) throw notFound("Order");
    if (!["confirmed", "offering", "assigned"].includes(o.status)) throw conflict("illegal_transition", "Only an order that has not been picked up can be assigned");
    if (o.driverId === driverId) return { o, prev: null, userId: null };
    const [d] = await candidates(tx, o, driverId);
    if (!d) throw notFound("Driver");
    const check = rankDrivers(toOrder(o), [{ ...d, excluded: false }]);
    const blockers = check.rejected[0]?.blockers ?? [];
    if (blockers.includes("unverified")) throw invalid("This driver is not approved yet", { driverId: "unverified" });
    if (blockers.length && !force) throw conflict("needs_force", `This driver has warnings: ${blockers.join(", ")}`);
    await tx.update(s.dispatchOffers).set({ status: "superseded", answeredAt: new Date() }).where(and(eq(s.dispatchOffers.orderId, o.id), inArray(s.dispatchOffers.status, ["pending", "accepted"])));
    await insertOffer(tx, o, scoreDriver(toOrder(o), d), true);
    const [u] = await tx.update(s.orders).set({ status: "assigned", driverId, assignedAt: new Date() }).where(eq(s.orders.id, o.id)).returning();
    await tx.insert(s.orderEvents).values({ id: uid("evt"), orderId: o.id, from: o.status === "assigned" ? "confirmed" : o.status, to: "assigned", actorId: actor.userId, actor: actor.role, note: o.driverId ? "Reassigned" : "Assigned by dispatch" });
    await audit(tx, actor, "dispatch.assign", "order", o.id, { driverId: o.driverId }, { driverId, force, blockers });
    return { o: u!, prev: o.driverId, userId: d.userId };
  });
  await resequence(driverId); if (r.prev) await resequence(r.prev);
  await publishOrder(r.o); if (r.prev) await publishOrder({ ...r.o, driverId: r.prev });
  if (r.userId) await notifyUsers([r.userId], { kind: "assigned", orderId, ar: ["أُسند إليك طلب", r.o.code], en: ["An order was assigned to you", r.o.code] });
  return r.o;
}

export function stopsOf(rows: OrderRow[]): Stop[] {
  return rows.flatMap((o): Stop[] => o.status === "returning" ? [{ id: `${o.id}:r`, orderId: o.id, kind: "dropoff", at: [o.pickupLng, o.pickupLat] }]
    : [...(o.status === "assigned" ? [{ id: `${o.id}:p`, orderId: o.id, kind: "pickup" as const, at: [o.pickupLng, o.pickupLat] as const }] : []), { id: `${o.id}:d`, orderId: o.id, kind: "dropoff" as const, at: [o.dropLng, o.dropLat] as const }]);
}
export async function driverRoute(driverId: string) {
  const db = await getDb();
  const [d] = await db.select().from(s.drivers).where(eq(s.drivers.id, driverId)); if (!d) throw notFound("Driver");
  const rows = await db.select().from(s.orders).where(and(eq(s.orders.driverId, driverId), inArray(s.orders.status, [...LOADED])));
  const stops = stopsOf(rows.filter((o) => o.status !== "delivery_failed"));
  return { rows, stops: stops.length ? sequenceStops([d.lng ?? stops[0]!.at[0], d.lat ?? stops[0]!.at[1]], stops) : [] };
}
export async function resequence(driverId: string) {
  const db = await getDb(), { stops } = await driverRoute(driverId);
  const order: string[] = []; for (const x of stops) if (!order.includes(x.orderId)) order.push(x.orderId);
  await Promise.all(order.map((oid, i) => db.update(s.orders).set({ stopSequence: i + 1, updatedAt: sql`${s.orders.updatedAt}` }).where(eq(s.orders.id, oid))));
}
export async function currentOffer(driverId: string): Promise<OfferDTO | null> {
  const db = await getDb();
  const [r] = await db.select({ f: s.dispatchOffers, o: s.orders, c: s.cities }).from(s.dispatchOffers).innerJoin(s.orders, eq(s.orders.id, s.dispatchOffers.orderId)).innerJoin(s.cities, eq(s.cities.id, s.orders.cityId)).where(and(eq(s.dispatchOffers.driverId, driverId), eq(s.dispatchOffers.status, "pending"), gte(s.dispatchOffers.expiresAt, new Date())));
  if (!r) return null;
  return { id: r.f.id, orderId: r.o.id, expiresAt: r.f.expiresAt.toISOString(), windowS: OFFER_WINDOW_S, payoutMinor: r.o.driverPayoutMinor, currency: r.o.currency, codMinor: r.o.codMinor, distanceM: r.o.distanceM, toPickupM: r.f.toPickupM, weightG: r.o.weightG, service: r.o.service, pickupLabel: r.o.pickupLabel, pickup: [r.o.pickupLng, r.o.pickupLat], dropoff: [r.o.dropLng, r.o.dropLat], cityAr: r.c.nameAr, cityEn: r.c.nameEn };
}

export async function getSetting<T>(key: string, fallback: T): Promise<T> { const db = await getDb(); const [r] = await db.select().from(s.settings).where(eq(s.settings.key, key)); return (r?.value as T | undefined) ?? fallback; }
export async function setSetting(actor: Actor, key: string, value: unknown) { const db = await getDb(); await db.insert(s.settings).values({ key, value: value as object }).onConflictDoUpdate({ target: s.settings.key, set: { value: value as object, updatedAt: new Date() } }); await audit(db, actor, "setting.update", "setting", key, null, { value }); }

/** Heartbeat: expire offers, move to the next driver, auto-dispatch, close dead shifts, send webhooks. Safe to run anywhere, any number of times. */
export async function tick() {
  const db = await getDb(), now = new Date();
  const expired = await db.update(s.dispatchOffers).set({ status: "expired", answeredAt: now }).where(and(eq(s.dispatchOffers.status, "pending"), lt(s.dispatchOffers.expiresAt, now))).returning();
  for (const f of expired) { await publish({ type: "offer", driverId: f.driverId, offerId: f.id, status: "expired", orderId: f.orderId }); await offerNext(f.orderId); }
  let offered = 0;
  if (await getSetting("autoDispatch", true)) {
    const soon = new Date(now.getTime() + 2 * 3_600_000), retry = new Date(now.getTime() - 60_000);
    const waiting = await db.select({ id: s.orders.id }).from(s.orders).where(and(eq(s.orders.status, "confirmed"), or(isNull(s.orders.scheduledFor), lte(s.orders.scheduledFor, soon)), sql`not exists (select 1 from ${s.dispatchOffers} f where f.order_id = ${s.orders.id} and f.created_at > ${retry.toISOString()}::timestamptz)`)).orderBy(asc(s.orders.createdAt)).limit(10);
    for (const o of waiting) if ((await offerNext(o.id)).offered) offered++;
  }
  const stale = await db.update(s.drivers).set({ online: false, shiftStartedAt: null }).where(and(eq(s.drivers.online, true), lt(s.drivers.lastSeenAt, new Date(now.getTime() - 20 * 60_000)))).returning();
  for (const d of stale) await publish({ type: "driver", driverId: d.id, lat: d.lat ?? 0, lng: d.lng ?? 0, online: false });
  const webhooks = await deliverWebhooks();
  await db.delete(s.driverLocations).where(lt(s.driverLocations.at, new Date(now.getTime() - 30 * 86_400_000)));
  return { expired: expired.length, offered, stale: stale.length, webhooks };
}
export { MAX_PICKUP_M, OPEN_STATUSES }; export type { VehicleType };
