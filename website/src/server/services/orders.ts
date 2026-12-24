import "server-only";
import { and, desc, eq, gte, ilike, inArray, isNotNull, lt, or, sql, type SQL } from "drizzle-orm";
import type { z } from "zod";
import { brand } from "@/config/brand";
import { ACTIVE_DELIVERY, assertTransition, DRIVER_MOVES, FAIL_REASONS, IllegalTransitionError, NATIONAL_ADDRESS_ERROR, normalizeNationalAddress, normalizePhone, OPEN_STATUSES, STATUS_LABELS, type FailReason, type moveInput, type OrderDTO, type orderInput, type orderQuery, type OrderStatus, type Page, type PublicTracking, type QuoteInput, quoteInput, type Service, type VehicleType } from "@/contract";
import { mulDiv } from "@/contract/money";
import { pointInPolygon } from "@/engines/geo";
import { priceOrder, type PricingRule } from "@/engines/pricing";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { AppError, conflict, forbidden, invalid, nextMorning, notFound, pin4, safeEqual, trackingCode, uid } from "../util";
import { routing, sms } from "../adapters";
import { audit, isOps, merchantUserIds, notifyUsers, opsUserIds, publishOrder, queueWebhook, type Actor, type Conn, type OrderRow } from "./core";
import { recordCompletion } from "./finance";

export async function loadRule(db: Conn, country: string, service: Service, vehicle: VehicleType): Promise<PricingRule> {
  const [r] = await db.select({ r: s.pricingRules, c: s.countries }).from(s.pricingRules).innerJoin(s.countries, eq(s.countries.code, s.pricingRules.countryCode)).where(and(eq(s.pricingRules.countryCode, country), eq(s.pricingRules.service, service), eq(s.pricingRules.vehicle, vehicle)));
  if (!r) throw invalid("We do not offer this service with this vehicle here yet", { service: "unavailable" });
  return { ...r.r, currency: r.c.currency, taxBps: r.c.taxBps, minMarginBps: r.c.minMarginBps };
}
export async function quote(input: QuoteInput) {
  const q = quoteInput.parse(input);
  return priceOrder(await loadRule(await getDb(), q.country, q.service, q.vehicle), q);
}
async function zoneFor(db: Conn, cityId: string, lng: number, lat: number) {
  const zs = await db.select().from(s.zones).where(and(eq(s.zones.cityId, cityId), eq(s.zones.active, true))).orderBy(s.zones.tier);
  return zs.find((z) => pointInPolygon([lng, lat], z.polygon)) ?? null;
}

/** The exact price createOrder would charge: same pickup, zone and distance. Public /quote only knows a distance somebody typed. */
export async function quoteOrder(merchantId: string, q: { pickupAddressId: string; cityId: string; lat?: number; lng?: number; service: Service; vehicle: VehicleType; weightG: number; codMinor: number }) {
  const db = await getDb();
  const [p] = await db.select({ a: s.pickupAddresses, country: s.merchants.countryCode }).from(s.pickupAddresses).innerJoin(s.merchants, eq(s.merchants.id, s.pickupAddresses.merchantId)).where(and(eq(s.pickupAddresses.id, q.pickupAddressId), eq(s.pickupAddresses.merchantId, merchantId), eq(s.pickupAddresses.archived, false)));
  if (!p) throw invalid("Choose one of your pickup addresses", { pickupAddressId: "not_found" });
  const [city] = await db.select().from(s.cities).where(eq(s.cities.id, q.cityId));
  if (!city || city.countryCode !== p.country) throw invalid("We do not deliver to this city yet", { cityId: "unavailable" });
  const lat = q.lat ?? city.lat, lng = q.lng ?? city.lng, [distanceM, zone, rule] = [await routing.distanceM([p.a.lng, p.a.lat], [lng, lat]), await zoneFor(db, city.id, lng, lat), await loadRule(db, p.country, q.service, q.vehicle)];
  const { driverPayoutMinor: _d, marginMinor: _m, marginBps: _b, belowMinimum: _n, ...price } = priceOrder(rule, { distanceM, weightG: q.weightG, zoneTier: zone?.tier ?? 1, codMinor: q.codMinor });
  return { ...price, distanceM };
}

/** Saudi carriers may not accept a parcel without a national address, so only a draft may lack one. */
function nationalFor(country: string, value: string | null | undefined, required: boolean): string | null {
  if (country !== "SA" || (!value?.trim() && !required)) return null;
  const n = normalizeNationalAddress(value ?? ""); if (!n) throw invalid(NATIONAL_ADDRESS_ERROR.en, { nationalAddress: "national_address" });
  return n;
}

export async function createOrder(actor: Actor, merchantId: string, raw: z.output<typeof orderInput>, opts: { isDemo?: boolean } = {}): Promise<OrderDTO> {
  const db = await getDb();
  const [m] = await db.select({ m: s.merchants, c: s.countries }).from(s.merchants).innerJoin(s.countries, eq(s.countries.code, s.merchants.countryCode)).where(eq(s.merchants.id, merchantId));
  if (!m || !m.m.active) throw forbidden("This merchant account is not active");
  const [pick] = await db.select().from(s.pickupAddresses).where(and(eq(s.pickupAddresses.id, raw.pickupAddressId), eq(s.pickupAddresses.merchantId, merchantId), eq(s.pickupAddresses.archived, false)));
  if (!pick) throw invalid("Choose one of your pickup addresses", { pickupAddressId: "not_found" });
  const [city] = await db.select().from(s.cities).where(eq(s.cities.id, raw.cityId));
  if (!city || city.countryCode !== m.m.countryCode) throw invalid("We do not deliver to this city yet", { cityId: "unavailable" });
  const phone = normalizePhone(raw.recipientPhone, m.m.countryCode);
  if (!phone) throw invalid("The recipient phone number is not valid", { recipientPhone: "invalid" });
  if (raw.codMinor > m.c.codLimitMinor) throw invalid("The cash amount is above the limit for this country", { codMinor: "above_limit" });
  const nationalAddress = nationalFor(m.m.countryCode, raw.nationalAddress, raw.confirm);
  const dLat = raw.lat ?? city.lat, dLng = raw.lng ?? city.lng;
  const [distanceM, zone, rule] = [await routing.distanceM([pick.lng, pick.lat], [dLng, dLat]), await zoneFor(db, city.id, dLng, dLat), await loadRule(db, m.m.countryCode, raw.service, raw.vehicle)];
  const q = priceOrder(rule, { distanceM, weightG: raw.weightG, zoneTier: zone?.tier ?? 1, codMinor: raw.codMinor });
  const status: OrderStatus = raw.confirm ? "confirmed" : "draft";
  const row = await db.transaction(async (tx) => {
    const [o] = await tx.insert(s.orders).values({
      id: uid("ord"), code: trackingCode(), merchantId, createdBy: actor.userId, status, service: raw.service, vehicle: raw.vehicle, countryCode: m.m.countryCode,
      pickupLabel: pick.label, pickupContact: pick.contactName, pickupPhone: pick.phone, pickupLine: pick.line, pickupLat: pick.lat, pickupLng: pick.lng,
      recipientName: raw.recipientName, recipientPhone: phone, cityId: city.id, zoneId: zone?.id ?? null, addressLine: raw.addressLine, landmark: raw.landmark || null, nationalAddress, dropLat: dLat, dropLng: dLng,
      contents: raw.contents, weightG: raw.weightG, distanceM, currency: q.currency, codMinor: raw.codMinor, codFeeMinor: q.codFeeMinor, priceMinor: q.priceMinor, taxMinor: q.taxMinor, driverPayoutMinor: q.driverPayoutMinor, marginMinor: q.marginMinor, belowMinimum: q.belowMinimum,
      deliveryPin: pin4(), reference: raw.reference || null, notes: raw.notes || null, scheduledFor: raw.scheduledFor ? new Date(raw.scheduledFor) : raw.confirm && raw.service === "next_day" ? nextMorning(m.c.timezone) : null, isDemo: opts.isDemo ?? m.m.isDemo,
    }).returning();
    await tx.insert(s.orderEvents).values({ id: uid("evt"), orderId: o!.id, from: null, to: status, actorId: actor.userId, actor: actor.role });
    return o!;
  });
  await publishOrder(row);
  await queueWebhook(merchantId, "order.created", { code: row.code, status: row.status, reference: row.reference });
  return (await toDTOs([row], actor))[0]!;
}

/** Loads one order only if this actor may see it. Unknown and forbidden look identical on purpose. */
export async function getOrderRow(actor: Actor, idOrCode: string): Promise<OrderRow> {
  const db = await getDb();
  const scope: SQL | undefined = isOps(actor) ? undefined : actor.merchantId ? eq(s.orders.merchantId, actor.merchantId) : actor.driverId ? eq(s.orders.driverId, actor.driverId) : sql`false`;
  const [o] = await db.select().from(s.orders).where(and(or(eq(s.orders.id, idOrCode), eq(s.orders.code, idOrCode.toUpperCase())), scope));
  if (!o) throw notFound("Order");
  return o;
}

export async function toDTOs(rows: OrderRow[], actor: Actor, withDetail = false): Promise<OrderDTO[]> {
  if (!rows.length) return [];
  const db = await getDb();
  const uniq = (xs: (string | null)[]) => [...new Set(xs.filter((x): x is string => !!x))];
  const dIds = uniq(rows.map((r) => r.driverId));
  const [cs, ms, ds, evs] = await Promise.all([
    db.select().from(s.cities).where(inArray(s.cities.id, uniq(rows.map((r) => r.cityId)))),
    db.select({ id: s.merchants.id, name: s.merchants.name }).from(s.merchants).where(inArray(s.merchants.id, uniq(rows.map((r) => r.merchantId)))),
    dIds.length ? db.select({ id: s.drivers.id, name: s.users.name, lat: s.drivers.lat, lng: s.drivers.lng, at: s.drivers.lastSeenAt }).from(s.drivers).innerJoin(s.users, eq(s.users.id, s.drivers.userId)).where(inArray(s.drivers.id, dIds)) : Promise.resolve([]),
    withDetail ? db.select().from(s.orderEvents).where(inArray(s.orderEvents.orderId, rows.map((r) => r.id))).orderBy(s.orderEvents.at) : Promise.resolve([]),
  ]);
  const ops = isOps(actor), drv = actor.role === "driver", iso = (d: Date | null) => d?.toISOString() ?? null;
  return rows.map((o) => {
    const c = cs.find((x) => x.id === o.cityId), d = ds.find((x) => x.id === o.driverId), live = ACTIVE_DELIVERY.includes(o.status);
    return {
      id: o.id, code: o.code, status: o.status, service: o.service, vehicle: o.vehicle, country: o.countryCode, currency: o.currency, recipientName: o.recipientName, recipientPhone: o.recipientPhone, cityAr: c?.nameAr ?? "", cityEn: c?.nameEn ?? "", addressLine: o.addressLine, landmark: o.landmark, nationalAddress: o.nationalAddress,
      pickupLabel: o.pickupLabel, pickupLine: o.pickupLine, pickupPhone: o.pickupPhone, pickup: [o.pickupLng, o.pickupLat], dropoff: [o.dropLng, o.dropLat], contents: o.contents, weightG: o.weightG, distanceM: o.distanceM, codMinor: o.codMinor, priceMinor: drv ? 0 : o.priceMinor, taxMinor: drv ? 0 : o.taxMinor,
      ...(ops || drv ? { driverPayoutMinor: o.driverPayoutMinor } : {}), ...(ops ? { marginMinor: o.marginMinor, belowMinimum: o.belowMinimum, isDemo: o.isDemo } : {}), ...(drv ? {} : { deliveryPin: o.deliveryPin }),
      reference: o.reference, notes: o.notes, failReason: o.failReason as FailReason | null, merchantId: o.merchantId, merchantName: ms.find((x) => x.id === o.merchantId)?.name ?? "", driverId: o.driverId, driverName: d?.name ?? null, stopSequence: o.stopSequence,
      scheduledFor: iso(o.scheduledFor), createdAt: o.createdAt.toISOString(), updatedAt: o.updatedAt.toISOString(), deliveredAt: iso(o.deliveredAt),
      ...(withDetail ? { events: evs.filter((e) => e.orderId === o.id).map((e) => ({ id: e.id, from: e.from, to: e.to, at: e.at.toISOString(), note: e.note, actor: e.actor })), driverPosition: (live || ops) && d?.lat != null && d.lng != null && d.at ? { lat: d.lat, lng: d.lng, at: d.at.toISOString() } : null } : {}),
    } satisfies OrderDTO;
  });
}
export const orderDetail = async (actor: Actor, id: string) => (await toDTOs([await getOrderRow(actor, id)], actor, true))[0]!;

const enc = (o: OrderRow) => Buffer.from(`${o.createdAt.toISOString()}|${o.id}`).toString("base64url");
export function decodeCursor(c: string): { at: Date; id: string } { const [a, i] = Buffer.from(c, "base64url").toString().split("|"); const at = new Date(a ?? ""); if (!i || Number.isNaN(at.getTime())) throw invalid("Bad cursor"); return { at, id: i }; }
export async function listOrders(actor: Actor, q: z.output<typeof orderQuery>): Promise<Page<OrderDTO>> {
  const db = await getDb(), w: (SQL | undefined)[] = [];
  if (!isOps(actor)) w.push(actor.merchantId ? eq(s.orders.merchantId, actor.merchantId) : actor.driverId ? eq(s.orders.driverId, actor.driverId) : sql`false`);
  else if (q.merchantId) w.push(eq(s.orders.merchantId, q.merchantId));
  if (q.driverId) w.push(eq(s.orders.driverId, q.driverId));
  if (q.status) w.push(q.status === "open" ? inArray(s.orders.status, [...OPEN_STATUSES]) : eq(s.orders.status, q.status));
  if (q.country) w.push(eq(s.orders.countryCode, q.country));
  if (q.service) w.push(eq(s.orders.service, q.service));
  if (q.from) w.push(gte(s.orders.createdAt, new Date(`${q.from}T00:00:00Z`)));
  if (q.to) w.push(lt(s.orders.createdAt, new Date(new Date(`${q.to}T00:00:00Z`).getTime() + 86_400_000)));
  if (q.q) { const like = `%${q.q.replace(/[\\%_]/g, "\\$&")}%`; w.push(or(ilike(s.orders.code, like), ilike(s.orders.recipientName, like), ilike(s.orders.recipientPhone, like), ilike(s.orders.reference, like))); }
  // Millisecond precision on both sides: JS dates cannot hold Postgres microseconds.
  const at = sql`date_trunc('milliseconds', ${s.orders.createdAt})`;
  if (q.cursor) { const c = decodeCursor(q.cursor); w.push(sql`(${at}, ${s.orders.id}) < (${c.at.toISOString()}::timestamptz, ${c.id})`); }
  const rows = await db.select().from(s.orders).where(and(...w)).orderBy(desc(at), desc(s.orders.id)).limit(q.limit + 1);
  const page = rows.slice(0, q.limit);
  return { items: await toDTOs(page, actor), nextCursor: rows.length > q.limit ? enc(page[page.length - 1]!) : null };
}

/** The only door through which an order changes status. */
export async function moveOrder(actor: Actor, idOrCode: string, m: z.output<typeof moveInput>): Promise<OrderDTO> {
  const visible = await getOrderRow(actor, idOrCode);
  if (actor.role === "driver" && !DRIVER_MOVES.includes(m.to)) throw forbidden("A driver cannot make this change");
  // Whoever counts the cash must not also be able to say a parcel was delivered.
  if (actor.role === "finance") throw forbidden("Finance cannot change an order's status");
  if (!isOps(actor) && actor.role !== "driver" && !["confirmed", "cancelled", "rescheduled", "returning"].includes(m.to)) throw forbidden("A merchant cannot make this change");
  if (!isOps(actor) && m.to === "confirmed" && visible.status !== "draft") throw forbidden("Only dispatch can return an order to the queue");
  if (["offering", "assigned"].includes(m.to)) throw invalid("Use dispatch to offer or assign an order");
  const db = await getDb();
  let badPin = false;
  const result = await db.transaction(async (tx) => {
    const [o] = await tx.select().from(s.orders).where(eq(s.orders.id, visible.id)).for("update");
    if (!o) throw notFound("Order");
    try { assertTransition(o.status, m.to); } catch (e) { if (e instanceof IllegalTransitionError) throw new AppError(409, e.code, e.message); throw e; }
    const set: Partial<typeof s.orders.$inferInsert> = { status: m.to };
    const now = new Date(), claimed = m.at ? new Date(m.at) : now;
    // Offline phones report when it happened. Accept that only within reason: never future, never before the last change.
    const when = claimed > now ? now : claimed < o.updatedAt ? (o.updatedAt > now ? now : o.updatedAt) : claimed;
    if (m.to === "picked_up") set.pickedUpAt = when;
    if (m.to === "confirmed" && o.status === "draft") {
      set.nationalAddress = nationalFor(o.countryCode, m.nationalAddress ?? o.nationalAddress, true);
      if (o.service === "next_day" && (!o.scheduledFor || o.scheduledFor <= now)) { const [c] = await tx.select({ tz: s.countries.timezone }).from(s.countries).where(eq(s.countries.code, o.countryCode)); set.scheduledFor = nextMorning(c!.tz, now); }
    }
    if (m.to === "confirmed") Object.assign(set, { driverId: null, stopSequence: null, assignedAt: null });
    if (m.to === "delivery_failed") { if (!m.reason) throw invalid("Choose why the delivery failed", { reason: "required" }); set.failReason = m.reason; set.attempts = o.attempts + 1; }
    if (m.to === "delivered") {
      if (actor.role === "driver" && !m.proof) throw invalid("Proof of delivery is required", { proof: "required" });
      if (o.codMinor > 0 && m.cashCollectedMinor !== o.codMinor) throw invalid("Confirm the exact cash collected", { cashCollectedMinor: `Expected ${o.codMinor}` });
      if (m.proof?.type === "code") {
        if (o.pinAttempts >= 5) throw new AppError(429, "pin_locked", "Too many wrong codes. Use a photo or signature instead.");
        if (!safeEqual(m.proof.code, o.deliveryPin)) { await tx.update(s.orders).set({ pinAttempts: o.pinAttempts + 1 }).where(eq(s.orders.id, o.id)); badPin = true; return null; }
      }
      if (m.proof?.type === "photo" && !m.proof.fileKey.startsWith(`${actor.userId}/`)) throw invalid("Upload the photo first", { proof: "not_found" });
      set.deliveredAt = when; set.stopSequence = null; set.failReason = null;
      if (m.proof) await tx.insert(s.proofs).values({ id: uid("pod"), orderId: o.id, type: m.proof.type, fileKey: m.proof.type === "photo" ? m.proof.fileKey : null, signaturePath: m.proof.type === "signature" ? m.proof.svgPath : null, recipientName: m.recipientName ?? null, lat: m.lat ?? null, lng: m.lng ?? null });
      await recordCompletion(tx, o, o.codMinor, actor);
    }
    if (m.to === "returned") {
      // A returned parcel is charged without the cash-handling fee.
      const sub = o.priceMinor - o.taxMinor, net = sub - o.codFeeMinor, tax = sub > 0 ? mulDiv(o.taxMinor, net, sub) : 0;
      const priced = { ...o, priceMinor: net + tax, taxMinor: tax };
      Object.assign(set, { priceMinor: net + tax, taxMinor: tax, codFeeMinor: 0, marginMinor: net - o.driverPayoutMinor, deliveredAt: when, stopSequence: null });
      await recordCompletion(tx, priced, 0, actor);
    }
    if (["delivered", "returned"].includes(m.to) && o.driverId) await tx.update(s.drivers).set(m.to === "delivered" ? { completed: sql`${s.drivers.completed} + 1`, idleSince: now, reliability: sql`least(1000, ${s.drivers.reliability} + 4)` } : { failed: sql`${s.drivers.failed} + 1`, idleSince: now }).where(eq(s.drivers.id, o.driverId));
    if (m.to === "cancelled" || m.to === "confirmed") await tx.update(s.dispatchOffers).set({ status: "superseded", answeredAt: now }).where(and(eq(s.dispatchOffers.orderId, o.id), inArray(s.dispatchOffers.status, ["pending", "accepted"])));
    const [u] = await tx.update(s.orders).set(set).where(eq(s.orders.id, o.id)).returning();
    await tx.insert(s.orderEvents).values({ id: uid("evt"), orderId: o.id, from: o.status, to: m.to, actorId: actor.userId, actor: actor.role, note: m.note ?? (m.reason ? FAIL_REASONS[m.reason].en : null), lat: m.lat ?? null, lng: m.lng ?? null, at: when });
    if (isOps(actor) && actor.userId) await audit(tx, actor, "order.move", "order", o.id, { status: o.status }, { status: m.to, reason: m.reason, note: m.note });
    return { row: u!, prevDriver: o.driverId };
  });
  if (badPin || !result) throw invalid("That delivery code is not correct", { proof: "wrong_code" });
  await afterMove(result.row, result.prevDriver);
  return (await toDTOs([result.row], actor, true))[0]!;
}

const trackUrl = (code: string, l: "ar" | "en" = "ar") => `${brand.url}/${l}/track/${code}`;
export async function afterMove(o: OrderRow, prevDriver?: string | null) {
  await publishOrder({ ...o, driverId: o.driverId ?? prevDriver ?? null });
  const label = STATUS_LABELS[o.status];
  if (["picked_up", "delivered", "delivery_failed", "returned", "cancelled"].includes(o.status)) await notifyUsers(await merchantUserIds(o.merchantId), { kind: "order", orderId: o.id, ar: [label.ar, `الشحنة ${o.code}`], en: [label.en, `Parcel ${o.code}`] });
  if (o.status === "delivery_failed") await notifyUsers(await opsUserIds(), { kind: "alert", orderId: o.id, ar: ["تعذّر التسليم", o.code], en: ["Delivery failed", o.code] });
  if (o.status === "picked_up" && !o.isDemo) await sms.send(o.recipientPhone, `شحنتك في الطريق مع ${brand.name.ar}. رمز الاستلام ${o.deliveryPin}، أعطه للسائق عند التسليم فقط.\n${trackUrl(o.code)}`).catch((e) => console.error("sms failed", e));
  const event = o.status === "delivered" ? "order.delivered" : o.status === "returned" ? "order.returned" : "order.updated";
  await queueWebhook(o.merchantId, event, { code: o.code, status: o.status, reference: o.reference });
}

/** Coarse on purpose: ~1 km grid for the area, live driver dot only while the parcel is moving. */
export async function publicTracking(code: string): Promise<PublicTracking> {
  const db = await getDb();
  const [r] = await db.select({ o: s.orders, c: s.cities, d: s.drivers }).from(s.orders).innerJoin(s.cities, eq(s.cities.id, s.orders.cityId)).leftJoin(s.drivers, and(eq(s.drivers.id, s.orders.driverId), isNotNull(s.drivers.lat))).where(eq(s.orders.code, code.toUpperCase().replace(/[^0-9A-Z]/g, "")));
  if (!r || r.o.status === "draft") throw notFound("Shipment");
  const evs = await db.select({ to: s.orderEvents.to, at: s.orderEvents.at }).from(s.orderEvents).where(eq(s.orderEvents.orderId, r.o.id)).orderBy(s.orderEvents.at);
  const coarse = (n: number) => Math.round(n * 100) / 100, live = r.o.status === "out_for_delivery" && r.d?.online && r.d.lat != null && r.d.lng != null && r.d.lastSeenAt;
  return {
    code: r.o.code, status: r.o.status, service: r.o.service, cityAr: r.c.nameAr, cityEn: r.c.nameEn, area: { lat: coarse(r.o.dropLat), lng: coarse(r.o.dropLng), radiusM: 1200 }, driver: live ? { lat: r.d!.lat!, lng: r.d!.lng!, at: r.d!.lastSeenAt!.toISOString() } : null,
    hasCod: r.o.codMinor > 0, scheduledFor: r.o.scheduledFor?.toISOString() ?? null, updatedAt: r.o.updatedAt.toISOString(), events: evs.filter((e) => !["draft", "offering"].includes(e.to)).map((e) => ({ to: e.to, at: e.at.toISOString() })),
  };
}
export async function rejectIfNotFinal(o: OrderRow) { if (!["delivered", "returned", "cancelled"].includes(o.status)) throw conflict("order_open", "The order is still open"); }
