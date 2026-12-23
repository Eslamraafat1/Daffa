import "server-only";
import { and, count, desc, eq, gte, inArray, isNotNull, sql } from "drizzle-orm";
import { locationInput, offerAnswer, OPEN_STATUSES, scanInput, shiftInput } from "@/contract";
import { cashState } from "@/engines/settlement";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { conflict, invalid, notFound, uid } from "../util";
import { publish } from "../bus";
import { requireDriver, type Actor } from "../services/core";
import { accountLines, balance, heldByDrivers } from "../services/finance";
import { answerOffer, currentOffer, driverRoute, resequence } from "../services/dispatch";
import { toDTOs } from "../services/orders";
import { route } from "./router";

async function self(a: Actor) { const [d] = await (await getDb()).select({ d: s.drivers, currency: s.countries.currency }).from(s.drivers).innerJoin(s.countries, eq(s.countries.code, s.drivers.countryCode)).where(eq(s.drivers.id, requireDriver(a))); if (!d) throw notFound("Driver"); return d; }
async function cash(a: Actor) { const { d, currency } = await self(a), db = await getDb(), heldMinor = (await heldByDrivers(db, [d.id])).get(d.id) ?? 0; return { currency, heldMinor, limitMinor: d.cashLimitMinor, ...cashState({ heldMinor, limitMinor: d.cashLimitMinor }) }; }

route({ method: "GET", path: "/driver/home", tag: "Driver", summary: "Shift, live offer, cash and today's numbers", access: "driver" }, async ({ actor }) => {
  const { d, currency } = await self(actor), db = await getDb(), day = new Date(Date.now() - 86_400_000);
  const [[t], [o], offer, c] = await Promise.all([
    db.select({ n: count(), earned: sql<string>`coalesce(sum(${s.orders.driverPayoutMinor}),0)` }).from(s.orders).where(and(eq(s.orders.driverId, d.id), inArray(s.orders.status, ["delivered", "returned"]), gte(s.orders.deliveredAt, day))),
    db.select({ n: count() }).from(s.orders).where(and(eq(s.orders.driverId, d.id), inArray(s.orders.status, [...OPEN_STATUSES]))), currentOffer(d.id), cash(actor)]);
  return { status: d.status, online: d.online, shiftStartedAt: d.shiftStartedAt, reliability: d.reliability, currency, offer, cash: c, openOrders: o!.n, last24h: { delivered: t!.n, earnedMinor: Number(t!.earned) } };
});
route({ method: "POST", path: "/driver/shift", tag: "Driver", summary: "Go online or offline. Location is only accepted during a shift.", access: "driver", body: shiftInput }, async ({ actor, body }) => {
  const { d } = await self(actor), db = await getDb(); if (body.online && d.status !== "approved") throw conflict("not_approved", "Your application is not approved yet");
  if (body.online && (body.lat == null || body.lng == null) && d.lat == null) throw invalid("Share your location to start a shift", { lat: "required" });
  const now = new Date(), [u] = await db.update(s.drivers).set({ online: body.online, shiftStartedAt: body.online ? (d.shiftStartedAt ?? now) : null, idleSince: body.online ? (d.online ? d.idleSince : now) : null, lastSeenAt: now, ...(body.lat != null && body.lng != null ? { lat: body.lat, lng: body.lng } : {}) }).where(eq(s.drivers.id, d.id)).returning();
  await publish({ type: "driver", driverId: d.id, lat: u!.lat ?? 0, lng: u!.lng ?? 0, online: u!.online }); if (body.online) await resequence(d.id);
  return { online: u!.online, shiftStartedAt: u!.shiftStartedAt };
});
route({ method: "POST", path: "/driver/location", tag: "Driver", summary: "Report positions while on shift; batches are accepted after signal loss", access: "driver", body: locationInput, rate: [240, 60] }, async ({ actor, body }) => {
  const { d } = await self(actor), db = await getDb(); if (!d.online) throw conflict("off_shift", "Location is only collected during a shift");
  const pts = body.points.map((p) => ({ ...p, at: new Date(p.at) })).filter((p) => p.at.getTime() <= Date.now() + 60_000 && (!d.shiftStartedAt || p.at >= new Date(d.shiftStartedAt.getTime() - 60_000))).sort((a, b) => a.at.getTime() - b.at.getTime()); if (!pts.length) return { accepted: 0 };
  await db.insert(s.driverLocations).values(pts.map((p) => ({ id: uid("loc"), driverId: d.id, lat: p.lat, lng: p.lng, heading: p.heading ?? null, speed: p.speed ?? null, at: p.at })));
  const last = pts.at(-1)!; await db.update(s.drivers).set({ lat: last.lat, lng: last.lng, heading: last.heading ?? null, lastSeenAt: new Date() }).where(eq(s.drivers.id, d.id));
  const active = await db.select({ m: s.orders.merchantId, code: s.orders.code, st: s.orders.status }).from(s.orders).where(and(eq(s.orders.driverId, d.id), inArray(s.orders.status, ["picked_up", "in_transit", "out_for_delivery"])));
  await publish({ type: "driver", driverId: d.id, lat: last.lat, lng: last.lng, heading: last.heading ?? null, online: true, merchantIds: [...new Set(active.map((x) => x.m))], codes: active.filter((x) => x.st === "out_for_delivery").map((x) => x.code) });
  return { accepted: pts.length };
});
route({ method: "GET", path: "/driver/offer", tag: "Driver", summary: "The offer waiting for an answer, if any", access: "driver" }, ({ actor }) => currentOffer(requireDriver(actor)));
route({ method: "POST", path: "/driver/offers/:id", tag: "Driver", summary: "Accept or decline an offer", access: "driver", body: offerAnswer, idempotent: true }, ({ actor, params, body }) => answerOffer(actor, requireDriver(actor), params.id!, body.accept));
route({ method: "GET", path: "/driver/route", tag: "Driver", summary: "Today's stops in the best order", access: "driver" }, async ({ actor }) => { const { rows, stops } = await driverRoute(requireDriver(actor)), dto = await toDTOs(rows, actor); return { stops: stops.map((x) => ({ id: x.id, kind: x.kind, at: x.at, order: dto.find((o) => o.id === x.orderId)! })), attention: dto.filter((o) => o.status === "delivery_failed") }; });
route({ method: "POST", path: "/driver/scan", tag: "Driver", summary: "Match a waybill barcode to one of my orders", access: "driver", body: scanInput }, async ({ actor, body }) => { const code = (/([A-Z0-9]{12})(?:[/?#].*)?$/.exec(body.code.trim().toUpperCase())?.[1] ?? body.code).toUpperCase(); const [o] = await (await getDb()).select().from(s.orders).where(and(eq(s.orders.code, code), eq(s.orders.driverId, requireDriver(actor)))); if (!o) throw notFound("An order of yours with this code"); return (await toDTOs([o], actor))[0]; });
route({ method: "GET", path: "/driver/cash", tag: "Driver", summary: "Cash in hand and what it is made of", access: "driver" }, async ({ actor }) => ({ ...(await cash(actor)), collections: await (await getDb()).select({ id: s.codCollections.id, code: s.orders.code, amountMinor: s.codCollections.amountMinor, status: s.codCollections.status, at: s.codCollections.collectedAt }).from(s.codCollections).innerJoin(s.orders, eq(s.orders.id, s.codCollections.orderId)).where(eq(s.codCollections.driverId, requireDriver(actor))).orderBy(desc(s.codCollections.collectedAt)).limit(100) }));
route({ method: "GET", path: "/driver/earnings", tag: "Driver", summary: "Earnings by day, balance and payouts", access: "driver" }, async ({ actor }) => {
  const { d, currency } = await self(actor), db = await getDb(), day = sql<string>`to_char(${s.orders.deliveredAt}, 'YYYY-MM-DD')`;
  const [daily, pays, bal, lines] = await Promise.all([db.select({ day, n: count(), earned: sql<string>`sum(${s.orders.driverPayoutMinor})` }).from(s.orders).where(and(eq(s.orders.driverId, d.id), isNotNull(s.orders.deliveredAt), gte(s.orders.deliveredAt, new Date(Date.now() - 30 * 86_400_000)))).groupBy(day).orderBy(day), db.select().from(s.payouts).where(and(eq(s.payouts.party, "driver"), eq(s.payouts.partyId, d.id))).orderBy(desc(s.payouts.createdAt)).limit(30), balance(db, "driver_payable", d.id, currency), accountLines("driver_payable", d.id)]);
  return { currency, balanceMinor: -bal, daily: daily.map((x) => ({ day: x.day, count: x.n, earnedMinor: Number(x.earned) })), payouts: pays, lines: lines.map((l) => ({ ...l, amountMinor: -l.amountMinor })), completed: d.completed, reliability: d.reliability };
});
