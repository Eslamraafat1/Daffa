import "server-only";
import { and, asc, desc, eq, inArray, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { brand } from "@/config/brand";
import { contactInput, documentInput, driverApplication, merchantSignup, messageInput, newsletterInput, normalizePhone, pageQuery, pushTokenInput, quoteInput, ticketInput, type Me } from "@/contract";
import { getAuth } from "../auth";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { AppError, conflict, invalid, notFound, uid } from "../util";
import { email as mail, payment, signLocalPayment, sniffType, storage, type PaymentProvider } from "../adapters";
import { audit, isOps, notifyUsers, opsUserIds, requireDriver, type Actor } from "../services/core";
import { balance, heldByDrivers, postTransaction } from "../services/finance";
import { decodeCursor, publicTracking, quote } from "../services/orders";
import { publish } from "../bus";
import { route } from "./router";

route({ method: "GET", path: "/health", tag: "Public", summary: "Liveness and database check", access: "public" }, async () => { await (await getDb()).execute(sql`select 1`); return { ok: true, at: new Date().toISOString() }; });
route({ method: "GET", path: "/countries", tag: "Public", summary: "Countries, currencies and cities we cover", access: "public" }, async () => {
  const db = await getDb();
  const [cs, ci] = await Promise.all([db.select().from(s.countries).where(eq(s.countries.active, true)), db.select().from(s.cities).where(eq(s.cities.active, true)).orderBy(asc(s.cities.nameEn))]);
  return brand.countries.flatMap((code) => cs.filter((c) => c.code === code)).map((c) => ({ code: c.code, nameAr: c.nameAr, nameEn: c.nameEn, currency: c.currency, taxBps: c.taxBps, timezone: c.timezone, dialCode: c.dialCode, codLimitMinor: c.codLimitMinor, cities: ci.filter((x) => x.countryCode === c.code).map((x) => ({ id: x.id, nameAr: x.nameAr, nameEn: x.nameEn, lat: x.lat, lng: x.lng })) }));
});
route({ method: "POST", path: "/quote", tag: "Public", summary: "Price a delivery with the live pricing engine", access: "public", body: quoteInput, rate: [120, 60] }, ({ body }) => quote(body));
route({ method: "GET", path: "/track/:code", tag: "Public", summary: "Public tracking: status and approximate area only", access: "public", rate: [60, 60] }, ({ params }) => publicTracking(params.code!));
route({ method: "GET", path: "/testimonials", tag: "Public", summary: "Published testimonials", access: "public" }, async () => (await getDb()).select({ id: s.testimonials.id, authorName: s.testimonials.authorName, authorRole: s.testimonials.authorRole, quoteAr: s.testimonials.quoteAr, quoteEn: s.testimonials.quoteEn }).from(s.testimonials).where(eq(s.testimonials.published, true)));
route({ method: "POST", path: "/contact", tag: "Public", summary: "Send a message to the team", access: "public", body: contactInput, rate: [5, 600], status: 201 }, async ({ body }) => {
  await (await getDb()).insert(s.leads).values({ id: uid("led"), kind: "contact", name: body.name, email: body.email, phone: body.phone || null, topic: body.topic, message: body.message, locale: body.locale });
  await notifyUsers(await opsUserIds(), { kind: "lead", ar: ["رسالة جديدة من الموقع", body.name], en: ["New website message", body.name] });
  return { ok: true };
});
route({ method: "POST", path: "/newsletter", tag: "Public", summary: "Subscribe to updates", access: "public", body: newsletterInput, rate: [5, 600], status: 201 }, async ({ body }) => {
  const db = await getDb(), e = body.email.toLowerCase();
  const [had] = await db.select().from(s.leads).where(and(eq(s.leads.kind, "newsletter"), eq(s.leads.email, e)));
  if (!had) await db.insert(s.leads).values({ id: uid("led"), kind: "newsletter", email: e, locale: body.locale });
  return { ok: true };
});

/* ---------- account ---------- */
export async function me(actor: Actor): Promise<Me> {
  const db = await getDb();
  const [u] = await db.select().from(s.users).where(eq(s.users.id, actor.userId!)); if (!u) throw notFound("User");
  const [m] = await db.select({ m: s.merchants, c: s.countries.currency }).from(s.merchantMembers).innerJoin(s.merchants, eq(s.merchants.id, s.merchantMembers.merchantId)).innerJoin(s.countries, eq(s.countries.code, s.merchants.countryCode)).where(eq(s.merchantMembers.userId, u.id));
  const [d] = await db.select({ d: s.drivers, c: s.countries.currency, v: s.vehicles.type }).from(s.drivers).innerJoin(s.countries, eq(s.countries.code, s.drivers.countryCode)).leftJoin(s.vehicles, and(eq(s.vehicles.driverId, s.drivers.id), eq(s.vehicles.active, true))).where(eq(s.drivers.userId, u.id));
  const docs = d ? await db.select({ type: s.driverDocuments.type, status: s.driverDocuments.status, note: s.driverDocuments.note }).from(s.driverDocuments).where(eq(s.driverDocuments.driverId, d.d.id)) : [];
  return { id: u.id, name: u.name, email: u.email, phone: u.phoneNumber, role: u.role, locale: u.locale === "en" ? "en" : "ar", merchant: m ? { id: m.m.id, name: m.m.name, country: m.m.countryCode, currency: m.c } : null,
    driver: d ? { id: d.d.id, status: d.d.status, online: d.d.online, country: d.d.countryCode, currency: d.c, cashLimitMinor: d.d.cashLimitMinor, vehicle: d.v, documents: docs } : null };
}
route({ method: "GET", path: "/me", tag: "Account", summary: "The signed-in user", access: "user" }, ({ actor }) => me(actor));
route({ method: "PATCH", path: "/me", tag: "Account", summary: "Update name or language", access: "user", body: z.object({ name: z.string().trim().min(2).max(80).optional(), locale: z.enum(["ar", "en"]).optional() }) }, async ({ actor, body }) => { if (Object.keys(body).length) await (await getDb()).update(s.users).set(body).where(eq(s.users.id, actor.userId!)); return me(actor); });
route({ method: "POST", path: "/me/merchant", tag: "Account", summary: "Open a merchant account for this user", access: ["merchant_owner"], body: merchantSignup, status: 201 }, async ({ actor, body }) => {
  const db = await getDb(), phone = normalizePhone(body.phone, body.country); if (!phone) throw invalid("The phone number is not valid", { phone: "invalid" });
  await db.transaction(async (tx) => {
    const [had] = await tx.select().from(s.merchantMembers).where(eq(s.merchantMembers.userId, actor.userId!)); if (had) throw conflict("already_merchant", "You already have a merchant account");
    const [d] = await tx.select().from(s.drivers).where(eq(s.drivers.userId, actor.userId!)); if (d) throw conflict("already_driver", "This account is a driver account");
    const [u] = await tx.select().from(s.users).where(eq(s.users.id, actor.userId!)), id = uid("mer");
    await tx.insert(s.merchants).values({ id, name: body.storeName, countryCode: body.country, phone, email: u!.email }); await tx.insert(s.merchantMembers).values({ merchantId: id, userId: actor.userId!, role: "owner" });
    await audit(tx, actor, "merchant.create", "merchant", id, null, body);
  });
  return me(actor);
});
route({ method: "POST", path: "/me/driver", tag: "Account", summary: "Apply to drive", access: "user", body: driverApplication, status: 201 }, async ({ actor, body }) => {
  const db = await getDb(), phone = normalizePhone(body.phone, body.country); if (!phone) throw invalid("The phone number is not valid", { phone: "invalid" });
  if (isOps(actor)) throw conflict("ops_account", "Use a personal account to apply");
  await db.transaction(async (tx) => {
    const [m] = await tx.select().from(s.merchantMembers).where(eq(s.merchantMembers.userId, actor.userId!)); if (m) throw conflict("already_merchant", "This account is a merchant account");
    const [had] = await tx.select().from(s.drivers).where(eq(s.drivers.userId, actor.userId!)); if (had) throw conflict("already_applied", "You already applied");
    const [c] = await tx.select({ c: s.countries, cityCountry: s.cities.countryCode }).from(s.cities).innerJoin(s.countries, eq(s.countries.code, s.cities.countryCode)).where(eq(s.cities.id, body.cityId)); if (!c || c.cityCountry !== body.country) throw invalid("Choose a city we cover", { cityId: "unavailable" });
    const id = uid("drv");
    await tx.insert(s.drivers).values({ id, userId: actor.userId!, countryCode: body.country, cityId: body.cityId, status: "applied", nationalIdLast4: body.nationalId.slice(-4), cashLimitMinor: c.c.driverCashLimitMinor });
    await tx.insert(s.vehicles).values({ id: uid("veh"), driverId: id, type: body.vehicle, plate: body.plate, capacityKg: body.capacityKg });
    const [u] = await tx.select().from(s.users).where(eq(s.users.id, actor.userId!)); if (!u!.phoneNumber) { const [other] = await tx.select({ id: s.users.id }).from(s.users).where(eq(s.users.phoneNumber, phone)); if (other) throw invalid("Another account uses this phone number", { phone: "taken" }); }
    await tx.update(s.users).set({ role: "driver", ...(u!.phoneNumber ? {} : { phoneNumber: phone }) }).where(eq(s.users.id, actor.userId!));
    await audit(tx, actor, "driver.apply", "driver", id, null, { country: body.country, vehicle: body.vehicle });
  });
  await notifyUsers(await opsUserIds(), { kind: "driver", ar: ["طلب انضمام سائق", actor.name ?? ""], en: ["New driver application", actor.name ?? ""] });
  return me(actor);
});
route({ method: "POST", path: "/driver/documents", tag: "Driver", summary: "Attach an uploaded document", access: "driver", body: documentInput, status: 201 }, async ({ actor, body }) => {
  const db = await getDb(), driverId = requireDriver(actor);
  if (!body.fileKey.startsWith(`${actor.userId}/`)) throw invalid("Upload the file first", { fileKey: "not_found" });
  const [old] = await db.select().from(s.driverDocuments).where(and(eq(s.driverDocuments.driverId, driverId), eq(s.driverDocuments.type, body.type)));
  if (old?.status === "approved") throw conflict("already_approved", "This document is already approved");
  await db.insert(s.driverDocuments).values({ id: uid("doc"), driverId, type: body.type, fileKey: body.fileKey }).onConflictDoUpdate({ target: [s.driverDocuments.driverId, s.driverDocuments.type], set: { fileKey: body.fileKey, status: "pending", note: null, reviewedBy: null } });
  if (old && old.fileKey !== body.fileKey) await storage.remove(old.fileKey);
  const n = await db.select({ t: s.driverDocuments.type }).from(s.driverDocuments).where(eq(s.driverDocuments.driverId, driverId));
  if (n.length === 4) await db.update(s.drivers).set({ status: "in_review" }).where(and(eq(s.drivers.id, driverId), inArray(s.drivers.status, ["applied", "rejected"])));
  return me(actor);
});
route({ method: "DELETE", path: "/me", tag: "Account", summary: "Delete my account and personal data", access: "user", rate: [5, 3600] }, async ({ actor }) => {
  const db = await getDb(), id = actor.userId!, open = ["confirmed", "offering", "assigned", "picked_up", "in_transit", "out_for_delivery", "delivery_failed", "rescheduled", "returning"] as const;
  if (isOps(actor)) throw conflict("ops_account", "An admin must remove staff accounts");
  const [d] = await db.select().from(s.drivers).where(eq(s.drivers.userId, id)), [m] = await db.select().from(s.merchantMembers).where(eq(s.merchantMembers.userId, id));
  const busy = d ? eq(s.orders.driverId, d.id) : m?.role === "owner" ? eq(s.orders.merchantId, m.merchantId) : null;
  if (busy) { const [o] = await db.select({ id: s.orders.id }).from(s.orders).where(and(busy, inArray(s.orders.status, [...open]))).limit(1); if (o) throw conflict("open_orders", "Finish or cancel your open orders first"); }
  if (d && ((await heldByDrivers(db, [d.id])).get(d.id) ?? 0) > 0) throw conflict("cash_held", "Hand over the cash you are holding first");
  const files = d ? await db.select({ k: s.driverDocuments.fileKey }).from(s.driverDocuments).where(eq(s.driverDocuments.driverId, d.id)) : [];
  await db.transaction(async (tx) => {
    if (d) { await tx.delete(s.driverDocuments).where(eq(s.driverDocuments.driverId, d.id)); await tx.delete(s.driverLocations).where(eq(s.driverLocations.driverId, d.id)); await tx.update(s.vehicles).set({ plate: "—", active: false }).where(eq(s.vehicles.driverId, d.id)); await tx.update(s.drivers).set({ status: "suspended", online: false, nationalIdLast4: null, payoutMethod: null, lat: null, lng: null }).where(eq(s.drivers.id, d.id)); }
    if (m) { await tx.delete(s.merchantMembers).where(and(eq(s.merchantMembers.userId, id), eq(s.merchantMembers.merchantId, m.merchantId))); if (m.role === "owner") { await tx.update(s.merchants).set({ active: false, phone: null, email: null, payoutMethod: null }).where(eq(s.merchants.id, m.merchantId)); await tx.update(s.apiKeys).set({ revokedAt: new Date() }).where(eq(s.apiKeys.merchantId, m.merchantId)); await tx.update(s.webhooks).set({ active: false }).where(eq(s.webhooks.merchantId, m.merchantId)); } }
    for (const t of [s.pushTokens, s.notifications, s.sessions, s.accounts] as const) await tx.delete(t).where(eq(t.userId, id));
    const [t] = await tx.select({ p: s.users.phoneNumber }).from(s.users).where(eq(s.users.id, id)); if (t?.p) await tx.delete(s.otpCodes).where(eq(s.otpCodes.phone, t.p));
    // Money records must stay for the law; the person behind them does not.
    await tx.update(s.users).set({ name: "Deleted account", email: `deleted-${id}@invalid`, phoneNumber: null, phoneNumberVerified: false, image: null, disabled: true }).where(eq(s.users.id, id));
    await audit(tx, { ...actor, ip: undefined }, "account.delete", "user", id);
  });
  for (const f of files) await storage.remove(f.k);
  return { ok: true };
});
route({ method: "GET", path: "/notifications", tag: "Account", summary: "Inbox, newest first", access: "user", query: pageQuery }, async ({ actor, query }) => {
  const db = await getDb(), at = sql`date_trunc('milliseconds', ${s.notifications.createdAt})`, c = query.cursor ? decodeCursor(query.cursor) : null;
  const rows = await db.select().from(s.notifications).where(and(eq(s.notifications.userId, actor.userId!), c ? sql`(${at}, ${s.notifications.id}) < (${c.at.toISOString()}::timestamptz, ${c.id})` : undefined)).orderBy(desc(at), desc(s.notifications.id)).limit(query.limit + 1);
  const [u] = await db.select({ n: sql<string>`count(*)` }).from(s.notifications).where(and(eq(s.notifications.userId, actor.userId!), isNull(s.notifications.readAt)));
  const items = rows.slice(0, query.limit), last = items.at(-1);
  return { items, unread: Number(u!.n), nextCursor: rows.length > query.limit && last ? Buffer.from(`${last.createdAt.toISOString()}|${last.id}`).toString("base64url") : null };
});
route({ method: "POST", path: "/notifications/read", tag: "Account", summary: "Mark everything as read", access: "user" }, async ({ actor }) => { await (await getDb()).update(s.notifications).set({ readAt: new Date() }).where(and(eq(s.notifications.userId, actor.userId!), isNull(s.notifications.readAt))); return { ok: true }; });
route({ method: "POST", path: "/push-tokens", tag: "Account", summary: "Register this device for push", access: "user", body: pushTokenInput }, async ({ actor, body }) => { await (await getDb()).insert(s.pushTokens).values({ ...body, userId: actor.userId! }).onConflictDoUpdate({ target: s.pushTokens.token, set: { userId: actor.userId!, platform: body.platform } }); return { ok: true }; });
route({ method: "DELETE", path: "/push-tokens/:token", tag: "Account", summary: "Stop push on this device", access: "user" }, async ({ actor, params }) => { await (await getDb()).delete(s.pushTokens).where(and(eq(s.pushTokens.token, params.token!), eq(s.pushTokens.userId, actor.userId!))); return { ok: true }; });

/* ---------- files: private, sniffed, owner-scoped ---------- */
route({ method: "POST", path: "/files", tag: "Files", summary: "Upload a JPEG, PNG, WebP or PDF up to 8 MB as the raw body", access: "user", rate: [60, 600], status: 201 }, async ({ actor, req }) => {
  const buf = new Uint8Array(await req.arrayBuffer()); if (!buf.length) throw invalid("The file is empty"); if (buf.length > 8 * 1024 * 1024) throw new AppError(413, "too_large", "The file is larger than 8 MB");
  const t = sniffType(buf); if (!t) throw new AppError(415, "bad_type", "Upload a JPEG, PNG, WebP or PDF");
  const key = `${actor.userId}/${uid("f")}.${t.ext}`; await storage.put(key, buf, t.mime); return Response.json({ key }, { status: 201 });
});
route({ method: "GET", path: "/files/:key*", tag: "Files", summary: "Read a private file you are allowed to see", access: "user" }, async ({ actor, params }) => {
  const key = params.key!; if (key.includes("..")) throw notFound("File");
  let ok = isOps(actor) || key.startsWith(`${actor.userId}/`);
  if (!ok && actor.merchantId) { const [p] = await (await getDb()).select({ id: s.proofs.id }).from(s.proofs).innerJoin(s.orders, eq(s.orders.id, s.proofs.orderId)).where(and(eq(s.proofs.fileKey, key), eq(s.orders.merchantId, actor.merchantId))); ok = !!p; }
  const b = ok ? await storage.get(key) : null; if (!b) throw notFound("File");
  return new Response(b as BodyInit, { headers: { "content-type": sniffType(b)?.mime ?? "application/octet-stream", "cache-control": "private, max-age=300", "x-content-type-options": "nosniff", "content-disposition": "inline", "content-security-policy": "default-src 'none'; sandbox" } });
});

/* ---------- support ---------- */
const canSee = async (actor: Actor, id: string) => { const [t] = await (await getDb()).select().from(s.tickets).where(and(eq(s.tickets.id, id), isOps(actor) ? undefined : or(eq(s.tickets.userId, actor.userId!), actor.merchantId ? eq(s.tickets.merchantId, actor.merchantId) : undefined))); if (!t) throw notFound("Ticket"); return t; };
route({ method: "GET", path: "/tickets", tag: "Support", summary: "My conversations, or all of them for ops", access: "user" }, async ({ actor }) => {
  const db = await getDb();
  return db.select({ id: s.tickets.id, subject: s.tickets.subject, status: s.tickets.status, createdAt: s.tickets.createdAt, updatedAt: s.tickets.updatedAt, userName: s.users.name, role: s.users.role, orderCode: s.orders.code, last: sql<string | null>`(select body from ticket_messages tm where tm.ticket_id = ${s.tickets.id} order by tm.created_at desc limit 1)` }).from(s.tickets).innerJoin(s.users, eq(s.users.id, s.tickets.userId)).leftJoin(s.orders, eq(s.orders.id, s.tickets.orderId)).where(isOps(actor) ? undefined : or(eq(s.tickets.userId, actor.userId!), actor.merchantId ? eq(s.tickets.merchantId, actor.merchantId) : undefined)).orderBy(desc(s.tickets.updatedAt)).limit(200);
});
route({ method: "POST", path: "/tickets", tag: "Support", summary: "Start a conversation", access: "user", body: ticketInput, status: 201, rate: [20, 3600] }, async ({ actor, body }) => {
  const db = await getDb(); let orderId: string | null = null;
  if (body.orderCode) { const [o] = await db.select().from(s.orders).where(eq(s.orders.code, body.orderCode.toUpperCase())); if (!o || !(isOps(actor) || o.merchantId === actor.merchantId || (actor.driverId && o.driverId === actor.driverId))) throw invalid("We could not find that order", { orderCode: "not_found" }); orderId = o.id; }
  const id = uid("tkt"); await db.transaction(async (tx) => { await tx.insert(s.tickets).values({ id, userId: actor.userId!, merchantId: actor.merchantId, orderId, subject: body.subject }); await tx.insert(s.ticketMessages).values({ id: uid("msg"), ticketId: id, authorId: actor.userId, fromOps: false, body: body.body }); });
  await publish({ type: "ticket", ticketId: id, userId: actor.userId! }); await notifyUsers(await opsUserIds(), { kind: "ticket", ar: ["تذكرة دعم جديدة", body.subject], en: ["New support ticket", body.subject] });
  return { id };
});
route({ method: "GET", path: "/tickets/:id", tag: "Support", summary: "One conversation with its messages", access: "user" }, async ({ actor, params }) => { const t = await canSee(actor, params.id!); return { ...t, messages: await (await getDb()).select({ id: s.ticketMessages.id, body: s.ticketMessages.body, fromOps: s.ticketMessages.fromOps, at: s.ticketMessages.createdAt }).from(s.ticketMessages).where(eq(s.ticketMessages.ticketId, t.id)).orderBy(asc(s.ticketMessages.createdAt)) }; });
route({ method: "POST", path: "/tickets/:id/messages", tag: "Support", summary: "Reply", access: "user", body: messageInput, status: 201, rate: [60, 600] }, async ({ actor, params, body }) => {
  const t = await canSee(actor, params.id!), db = await getDb(), ops = isOps(actor);
  await db.insert(s.ticketMessages).values({ id: uid("msg"), ticketId: t.id, authorId: actor.userId, fromOps: ops, body: body.body }); await db.update(s.tickets).set({ status: ops ? "waiting" : "open", updatedAt: new Date() }).where(eq(s.tickets.id, t.id));
  await publish({ type: "ticket", ticketId: t.id, userId: t.userId }); if (ops) await notifyUsers([t.userId], { kind: "ticket", ar: ["رد من فريق الدعم", t.subject], en: ["Support replied", t.subject] });
  return { ok: true };
});
route({ method: "POST", path: "/tickets/:id/close", tag: "Support", summary: "Close a conversation", access: "user" }, async ({ actor, params }) => { const t = await canSee(actor, params.id!); await (await getDb()).update(s.tickets).set({ status: "closed" }).where(eq(s.tickets.id, t.id)); return { ok: true }; });

/* ---------- payments ---------- */
async function settlePayment(provider: PaymentProvider, r: { paymentId: string; providerRef: string; paid: boolean; amountMinor: number; currency: string }) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [p] = await tx.select().from(s.payments).where(and(eq(s.payments.id, r.paymentId), eq(s.payments.provider, provider))).for("update");
    if (!p) throw notFound("Payment"); if (p.status === "paid") return { ok: true, repeated: true };
    if (p.amountMinor !== r.amountMinor || p.currency !== r.currency) throw invalid("The paid amount does not match");
    await tx.update(s.payments).set({ status: r.paid ? "paid" : "failed", providerRef: r.providerRef }).where(eq(s.payments.id, p.id));
    if (r.paid) await postTransaction(tx, { kind: "topup", currency: p.currency, key: `topup:${p.id}`, memo: r.providerRef, entries: [{ account: "daffa_cash", ownerId: null, amountMinor: p.amountMinor }, { account: "merchant_payable", ownerId: p.merchantId, amountMinor: -p.amountMinor }] });
    return { ok: true };
  });
}
route({ method: "POST", path: "/payments/webhook/:provider", tag: "Payments", summary: "Provider callback, signature-verified", access: "public", body: z.record(z.string(), z.unknown()) }, async ({ params, body, req, url }) => {
  const p = params.provider as PaymentProvider, d = payment.drivers[p]; if (!d || p === "local") throw notFound("Provider");
  return settlePayment(p, d.verify(body, { headers: req.headers, url }));
});
route({ method: "POST", path: "/payments/sandbox/:id", tag: "Payments", summary: "Complete a local sandbox payment (refused in production)", access: "merchant" }, async ({ actor, params, req, url }) => {
  const [p] = await (await getDb()).select().from(s.payments).where(and(eq(s.payments.id, params.id!), eq(s.payments.merchantId, actor.merchantId!), eq(s.payments.provider, "local"))); if (!p) throw notFound("Payment");
  return settlePayment("local", payment.drivers.local.verify({ id: p.id, amountMinor: p.amountMinor, currency: p.currency, signature: signLocalPayment(p.id, p.amountMinor, p.currency) }, { headers: req.headers, url }));
});
export { balance, getAuth, mail };
