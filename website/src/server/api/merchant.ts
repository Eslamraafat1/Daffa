import "server-only";
import { and, asc, count, desc, eq, gte, inArray, isNull, sql } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { brand } from "@/config/brand";
import { addressInput, apiKeyInput, BULK_COLUMNS, bulkInput, inviteInput, moveInput, normalizeNationalAddress, normalizePhone, orderInput, orderQuery, parseMoney, SERVICES, toLatinDigits, webhookInput, type Currency, type Service } from "@/contract";
import { getAuth } from "../auth";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { conflict, forbidden, invalid, isProd, notFound, sha256, uid } from "../util";
import { email, payment } from "../adapters";
import { audit, isPrivateHost, queueWebhook, requireMerchant, type Actor } from "../services/core";
import { accountLines, merchantWallet } from "../services/finance";
import { createOrder, getOrderRow, listOrders, moveOrder, orderDetail, quoteOrder } from "../services/orders";
import { route } from "./router";

const owner = (a: Actor) => { if (a.role !== "merchant_owner") throw forbidden("Only the account owner can do this"); return requireMerchant(a); };
async function merchantOf(a: Actor) { const db = await getDb(); const [m] = await db.select({ m: s.merchants, currency: s.countries.currency }).from(s.merchants).innerJoin(s.countries, eq(s.countries.code, s.merchants.countryCode)).where(eq(s.merchants.id, requireMerchant(a))); if (!m) throw notFound("Merchant"); return m; }

route({ method: "GET", path: "/orders", tag: "Orders", summary: "Orders you can see, newest first", access: "user", apiKey: true, query: orderQuery }, ({ actor, query }) => listOrders(actor, query));
route({ method: "POST", path: "/orders", tag: "Orders", summary: "Create an order", access: "merchant", apiKey: true, idempotent: true, body: orderInput, status: 201, rate: [300, 60] }, ({ actor, body }) => createOrder(actor, requireMerchant(actor), body));
route({ method: "POST", path: "/orders/quote", tag: "Orders", summary: "The exact price of an order before you create it", access: "merchant", apiKey: true, body: orderInput.pick({ pickupAddressId: true, cityId: true, lat: true, lng: true, service: true, vehicle: true, weightG: true, codMinor: true }), rate: [240, 60] }, ({ actor, body }) => quoteOrder(requireMerchant(actor), body));
route({ method: "GET", path: "/orders/:id", tag: "Orders", summary: "One order by ID or tracking code", access: "user", apiKey: true }, ({ actor, params }) => orderDetail(actor, params.id!));
route({ method: "POST", path: "/orders/:id/move", tag: "Orders", summary: "Change an order's status (state machine enforced)", access: "user", apiKey: true, idempotent: true, body: moveInput }, ({ actor, params, body }) => moveOrder(actor, params.id!, body));
route({ method: "GET", path: "/orders/:id/proof", tag: "Orders", summary: "Proof of delivery", access: "user", apiKey: true }, async ({ actor, params }) => { const o = await getOrderRow(actor, params.id!); const [p] = await (await getDb()).select().from(s.proofs).where(eq(s.proofs.orderId, o.id)); return p ?? null; });

/** Small RFC 4180 reader: quotes, escaped quotes, CRLF, BOM, comma or semicolon. */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ""), first = t.slice(0, t.search(/\r?\n|$/)), sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",";
  const rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]!;
    if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; } else cell += c;
  }
  if (cell || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
route({ method: "POST", path: "/orders/bulk", tag: "Orders", summary: "Import up to 500 orders from CSV, with row-level errors", access: "merchant", apiKey: true, idempotent: true, body: bulkInput, rate: [20, 600] }, async ({ actor, body }) => {
  const m = await merchantOf(actor), db = await getDb(), rows = parseCsv(body.csv), head = (rows.shift() ?? []).map((h) => h.trim().toLowerCase());
  const missing = ["recipient_name", "recipient_phone", "city", "address", "contents", "weight_kg"].filter((c) => !head.includes(c)); if (missing.length) throw invalid(`Missing columns: ${missing.join(", ")}`, { csv: `Expected: ${BULK_COLUMNS.join(", ")}` });
  if (rows.length > 500) throw invalid("Import at most 500 rows at a time", { csv: "too_many_rows" });
  const cities = await db.select().from(s.cities).where(eq(s.cities.countryCode, m.m.countryCode)), norm = (x: string) => x.trim().toLowerCase().replace(/[أإآ]/g, "ا").replace(/ة/g, "ه");
  const errors: { row: number; column: string; message: string }[] = [], good: { row: number; input: z.output<typeof orderInput> }[] = [];
  rows.forEach((r, i) => {
    const line = i + 2, get = (c: string) => (r[head.indexOf(c)] ?? "").trim(), bad = (column: string, message: string) => errors.push({ row: line, column, message }), before = errors.length;
    const city = cities.find((c) => [c.nameAr, c.nameEn, c.id].some((n) => norm(n) === norm(get("city")))); if (!city) bad("city", "not_covered");
    if (!normalizePhone(get("recipient_phone"), m.m.countryCode)) bad("recipient_phone", "invalid_phone");
    const kg = /^\d+(\.\d{1,3})?$/.test(toLatinDigits(get("weight_kg")).replace("٫", ".")) ? Math.round(Number(toLatinDigits(get("weight_kg")).replace("٫", ".")) * 1000) : 0; if (kg < 1) bad("weight_kg", "invalid_number");
    const cod = get("cod") ? parseMoney(get("cod"), m.currency) : 0; if (cod === null) bad("cod", "invalid_amount");
    const service = (get("service") || "same_day") as Service; if (!SERVICES.includes(service)) bad("service", "unknown_service");
    if (m.m.countryCode === "SA" && !normalizeNationalAddress(get("national_address"))) bad("national_address", "national_address");
    const p = orderInput.safeParse({ pickupAddressId: body.pickupAddressId, service, recipientName: get("recipient_name"), recipientPhone: get("recipient_phone"), cityId: city?.id ?? "x", addressLine: get("address"), contents: get("contents"), weightG: kg || 1, codMinor: cod ?? 0, reference: get("reference") || undefined, notes: get("notes") || undefined, nationalAddress: get("national_address") || undefined });
    if (!p.success) { const map: Record<string, string> = { recipientName: "recipient_name", recipientPhone: "recipient_phone", addressLine: "address", contents: "contents", reference: "reference", notes: "notes" }; for (const e of p.error.issues) { const c = map[String(e.path[0])]; if (c && !errors.some((x) => x.row === line && x.column === c)) bad(c, "invalid"); } }
    if (errors.length === before && p.success) good.push({ row: line, input: p.data });
  });
  if (body.dryRun) return { total: rows.length, valid: good.length, created: [], errors };
  const created: { row: number; code: string }[] = [];
  for (const g of good) { try { created.push({ row: g.row, code: (await createOrder(actor, m.m.id, g.input)).code }); } catch (e) { errors.push({ row: g.row, column: "order", message: e instanceof Error ? e.message : "failed" }); } }
  return { total: rows.length, valid: good.length, created, errors: errors.sort((a, b) => a.row - b.row) };
});

route({ method: "GET", path: "/addresses", tag: "Merchant", summary: "Pickup addresses", access: "merchant", apiKey: true }, async ({ actor }) => (await getDb()).select().from(s.pickupAddresses).where(and(eq(s.pickupAddresses.merchantId, requireMerchant(actor)), eq(s.pickupAddresses.archived, false))).orderBy(desc(s.pickupAddresses.isDefault), asc(s.pickupAddresses.createdAt)));
async function saveAddress(actor: Actor, body: z.output<typeof addressInput>, id?: string) {
  const m = await merchantOf(actor), db = await getDb(), [c] = await db.select().from(s.cities).where(eq(s.cities.id, body.cityId)); if (!c || c.countryCode !== m.m.countryCode) throw invalid("Choose a city we cover", { cityId: "unavailable" });
  const phone = normalizePhone(body.phone, m.m.countryCode); if (!phone) throw invalid("The phone number is not valid", { phone: "invalid" });
  return db.transaction(async (tx) => {
    const [n] = await tx.select({ n: count() }).from(s.pickupAddresses).where(and(eq(s.pickupAddresses.merchantId, m.m.id), eq(s.pickupAddresses.archived, false))), first = n!.n === 0;
    if (body.isDefault) await tx.update(s.pickupAddresses).set({ isDefault: false }).where(eq(s.pickupAddresses.merchantId, m.m.id));
    const v = { ...body, phone, lat: body.lat ?? c.lat, lng: body.lng ?? c.lng, isDefault: body.isDefault || (first && !id) };
    const [row] = id ? await tx.update(s.pickupAddresses).set(v).where(and(eq(s.pickupAddresses.id, id), eq(s.pickupAddresses.merchantId, m.m.id))).returning() : await tx.insert(s.pickupAddresses).values({ ...v, id: uid("adr"), merchantId: m.m.id }).returning();
    if (!row) throw notFound("Address"); return row;
  });
}
route({ method: "POST", path: "/addresses", tag: "Merchant", summary: "Add a pickup address", access: "merchant", body: addressInput, status: 201 }, ({ actor, body }) => saveAddress(actor, body));
route({ method: "PUT", path: "/addresses/:id", tag: "Merchant", summary: "Edit a pickup address", access: "merchant", body: addressInput }, ({ actor, body, params }) => saveAddress(actor, body, params.id));
route({ method: "DELETE", path: "/addresses/:id", tag: "Merchant", summary: "Archive a pickup address", access: "merchant" }, async ({ actor, params }) => { const [r] = await (await getDb()).update(s.pickupAddresses).set({ archived: true, isDefault: false }).where(and(eq(s.pickupAddresses.id, params.id!), eq(s.pickupAddresses.merchantId, requireMerchant(actor)))).returning(); if (!r) throw notFound("Address"); return { ok: true }; });

route({ method: "GET", path: "/merchant/overview", tag: "Merchant", summary: "Today at a glance", access: "merchant" }, async ({ actor }) => {
  const m = await merchantOf(actor), db = await getDb(), by = await db.select({ status: s.orders.status, n: count() }).from(s.orders).where(eq(s.orders.merchantId, m.m.id)).groupBy(s.orders.status);
  const [today] = await db.select({ n: count() }).from(s.orders).where(and(eq(s.orders.merchantId, m.m.id), gte(s.orders.createdAt, new Date(Date.now() - 86_400_000)))), w = await merchantWallet(m.m.id, m.currency);
  return { byStatus: Object.fromEntries(by.map((b) => [b.status, b.n])), last24h: today!.n, wallet: { currency: w.currency, netMinor: w.netMinor, readyMinor: w.readyMinor, withDriversMinor: w.withDriversMinor } };
});
route({ method: "GET", path: "/merchant/analytics", tag: "Merchant", summary: "Volume, success and cost over a period", access: "merchant", query: z.object({ days: z.coerce.number().int().min(7).max(180).default(30) }) }, async ({ actor, query }) => {
  const m = await merchantOf(actor), db = await getDb(), since = new Date(Date.now() - query.days * 86_400_000), w = and(eq(s.orders.merchantId, m.m.id), gte(s.orders.createdAt, since)), day = sql<string>`to_char(${s.orders.createdAt}, 'YYYY-MM-DD')`;
  const [daily, cities, [t]] = await Promise.all([
    db.select({ day, total: count(), delivered: sql<number>`(count(*) filter (where ${s.orders.status} = 'delivered'))::int` }).from(s.orders).where(w).groupBy(day).orderBy(day),
    db.select({ ar: s.cities.nameAr, en: s.cities.nameEn, n: count() }).from(s.orders).innerJoin(s.cities, eq(s.cities.id, s.orders.cityId)).where(w).groupBy(s.cities.nameAr, s.cities.nameEn).orderBy(desc(count())).limit(8),
    db.select({ total: count(), delivered: sql<number>`(count(*) filter (where ${s.orders.status} = 'delivered'))::int`, returned: sql<number>`(count(*) filter (where ${s.orders.status} in ('returned','returning')))::int`, spend: sql<string>`coalesce(sum(${s.orders.priceMinor}) filter (where ${s.orders.status} in ('delivered','returned')),0)`, cod: sql<string>`coalesce(sum(${s.orders.codMinor}) filter (where ${s.orders.status} = 'delivered'),0)`, hours: sql<number | null>`(avg(extract(epoch from (${s.orders.deliveredAt} - ${s.orders.pickedUpAt}))/3600) filter (where ${s.orders.status} = 'delivered'))::float` }).from(s.orders).where(w),
  ]);
  return { currency: m.currency, daily, cities, totals: { ...t!, spend: Number(t!.spend), cod: Number(t!.cod) } };
});
route({ method: "GET", path: "/merchant/wallet", tag: "Merchant", summary: "COD wallet and payouts", access: "merchant" }, async ({ actor }) => { const m = await merchantOf(actor); return { ...(await merchantWallet(m.m.id, m.currency)), lines: (await accountLines("merchant_payable", m.m.id)).map((l) => ({ ...l, amountMinor: -l.amountMinor })) }; });
route({ method: "POST", path: "/merchant/topup", tag: "Merchant", summary: "Pay a balance owed for prepaid deliveries", access: "merchant", idempotent: true, body: z.object({ amountMinor: z.number().int().min(100).max(100_000_000), locale: z.enum(["ar", "en"]).default("ar") }), status: 201 }, async ({ actor, body }) => {
  owner(actor); const m = await merchantOf(actor), db = await getDb(), provider = payment.providerFor(m.m.countryCode), id = uid("pmt"), [u] = await db.select().from(s.users).where(eq(s.users.id, actor.userId!));
  await db.insert(s.payments).values({ id, merchantId: m.m.id, provider, amountMinor: body.amountMinor, currency: m.currency as Currency, createdBy: actor.userId });
  const r = await payment.drivers[provider].start({ id, amountMinor: body.amountMinor, currency: m.currency, customer: { name: u!.name, email: u!.email, phone: u!.phoneNumber ?? m.m.phone ?? "" }, returnUrl: `${brand.url}/${body.locale}/merchant/wallet?payment=${id}`, webhookUrl: `${brand.url}/api/v1/payments/webhook/${provider}` });
  await db.update(s.payments).set({ providerRef: r.providerRef }).where(eq(s.payments.id, id)); return { id, provider, redirectUrl: r.redirectUrl };
});
route({ method: "GET", path: "/merchant/invoices", tag: "Merchant", summary: "Monthly invoices", access: "merchant" }, async ({ actor }) => (await getDb()).select().from(s.invoices).where(eq(s.invoices.merchantId, requireMerchant(actor))).orderBy(desc(s.invoices.periodStart)));
route({ method: "PATCH", path: "/merchant", tag: "Merchant", summary: "Update store details", access: "merchant", body: z.object({ name: z.string().trim().min(2).max(80), phone: z.string().trim().max(24) }) }, async ({ actor, body }) => { const id = owner(actor), m = await merchantOf(actor), phone = normalizePhone(body.phone, m.m.countryCode); if (!phone) throw invalid("The phone number is not valid", { phone: "invalid" }); await (await getDb()).update(s.merchants).set({ name: body.name, phone }).where(eq(s.merchants.id, id)); return { ok: true }; });
route({ method: "GET", path: "/merchant/profile", tag: "Merchant", summary: "Store details", access: "merchant" }, async ({ actor }) => { const { m: { payoutMethod: _p, ...m }, currency } = await merchantOf(actor); return { ...m, currency }; });

route({ method: "GET", path: "/merchant/team", tag: "Merchant", summary: "Team members", access: "merchant" }, async ({ actor }) => (await getDb()).select({ id: s.users.id, name: s.users.name, email: s.users.email, role: s.merchantMembers.role, joinedAt: s.merchantMembers.createdAt }).from(s.merchantMembers).innerJoin(s.users, eq(s.users.id, s.merchantMembers.userId)).where(eq(s.merchantMembers.merchantId, requireMerchant(actor))));
route({ method: "POST", path: "/merchant/team", tag: "Merchant", summary: "Add a staff member; they receive a link to set a password", access: "merchant", body: inviteInput, status: 201, rate: [20, 3600] }, async ({ actor, body }) => {
  const merchantId = owner(actor), db = await getDb(), e = body.email.toLowerCase(), [had] = await db.select().from(s.users).where(eq(s.users.email, e)); if (had) throw conflict("email_taken", "This email already has an account");
  const auth = await getAuth(), r = await auth.api.signUpEmail({ body: { name: body.name, email: e, password: randomBytes(24).toString("base64url") } });
  await db.update(s.users).set({ role: "merchant_staff" }).where(eq(s.users.id, r.user.id)); await db.insert(s.merchantMembers).values({ merchantId, userId: r.user.id, role: "staff" }); await db.delete(s.sessions).where(eq(s.sessions.userId, r.user.id));
  await auth.api.requestPasswordReset({ body: { email: e, redirectTo: `${brand.url}/ar/reset-password?welcome=1` } }).catch(() => email.send({ to: e, subject: brand.name.en, html: `${brand.url}/ar/forgot-password` }));
  await audit(db, actor, "team.add", "user", r.user.id, null, { email: e }); return { id: r.user.id };
});
route({ method: "DELETE", path: "/merchant/team/:id", tag: "Merchant", summary: "Remove a staff member", access: "merchant" }, async ({ actor, params }) => { const merchantId = owner(actor), db = await getDb(); const [r] = await db.delete(s.merchantMembers).where(and(eq(s.merchantMembers.merchantId, merchantId), eq(s.merchantMembers.userId, params.id!), eq(s.merchantMembers.role, "staff"))).returning(); if (!r) throw notFound("Team member"); await db.update(s.users).set({ disabled: true }).where(eq(s.users.id, r.userId)); await db.delete(s.sessions).where(eq(s.sessions.userId, r.userId)); await audit(db, actor, "team.remove", "user", r.userId); return { ok: true }; });

route({ method: "GET", path: "/merchant/api-keys", tag: "Developer", summary: "API keys (never the secret)", access: "merchant" }, async ({ actor }) => (await getDb()).select({ id: s.apiKeys.id, name: s.apiKeys.name, prefix: s.apiKeys.prefix, lastUsedAt: s.apiKeys.lastUsedAt, createdAt: s.apiKeys.createdAt }).from(s.apiKeys).where(and(eq(s.apiKeys.merchantId, owner(actor)), isNull(s.apiKeys.revokedAt))).orderBy(desc(s.apiKeys.createdAt)));
route({ method: "POST", path: "/merchant/api-keys", tag: "Developer", summary: "Create a key; the secret is shown once", access: "merchant", body: apiKeyInput, status: 201 }, async ({ actor, body }) => { const merchantId = owner(actor), db = await getDb(), key = `dfk_${randomBytes(24).toString("base64url")}`, id = uid("key"); await db.insert(s.apiKeys).values({ id, merchantId, name: body.name, prefix: key.slice(0, 10), hash: sha256(key) }); await audit(db, actor, "apikey.create", "api_key", id, null, { name: body.name }); return { id, key }; });
route({ method: "DELETE", path: "/merchant/api-keys/:id", tag: "Developer", summary: "Revoke a key", access: "merchant" }, async ({ actor, params }) => { const db = await getDb(), [r] = await db.update(s.apiKeys).set({ revokedAt: new Date() }).where(and(eq(s.apiKeys.id, params.id!), eq(s.apiKeys.merchantId, owner(actor)))).returning(); if (!r) throw notFound("Key"); await audit(db, actor, "apikey.revoke", "api_key", r.id); return { ok: true }; });
route({ method: "GET", path: "/merchant/webhooks", tag: "Developer", summary: "Webhooks with recent deliveries", access: "merchant" }, async ({ actor }) => { const db = await getDb(), hooks = await db.select().from(s.webhooks).where(and(eq(s.webhooks.merchantId, owner(actor)), eq(s.webhooks.active, true))); const ds = hooks.length ? await db.select({ id: s.webhookDeliveries.id, webhookId: s.webhookDeliveries.webhookId, event: s.webhookDeliveries.event, status: s.webhookDeliveries.status, attempt: s.webhookDeliveries.attempt, responseCode: s.webhookDeliveries.responseCode, createdAt: s.webhookDeliveries.createdAt }).from(s.webhookDeliveries).where(inArray(s.webhookDeliveries.webhookId, hooks.map((h) => h.id))).orderBy(desc(s.webhookDeliveries.createdAt)).limit(40) : []; return hooks.map((h) => ({ id: h.id, url: h.url, events: h.events, createdAt: h.createdAt, deliveries: ds.filter((d) => d.webhookId === h.id) })); });
route({ method: "POST", path: "/merchant/webhooks", tag: "Developer", summary: "Add a webhook; the signing secret is shown once", access: "merchant", body: webhookInput, status: 201 }, async ({ actor, body }) => { const merchantId = owner(actor), u = new URL(body.url); if (isProd() && (u.protocol !== "https:" || isPrivateHost(u.hostname))) throw invalid("Use a public https address", { url: "invalid" }); const id = uid("whk"), secret = `whsec_${randomBytes(24).toString("base64url")}`; await (await getDb()).insert(s.webhooks).values({ id, merchantId, url: body.url, events: body.events, secret }); return { id, secret }; });
route({ method: "POST", path: "/merchant/webhooks/test", tag: "Developer", summary: "Send a sample order.updated event", access: "merchant", rate: [20, 600] }, async ({ actor }) => { await queueWebhook(owner(actor), "order.updated", { code: "TEST", status: "in_transit", reference: null }); return { ok: true }; });
route({ method: "DELETE", path: "/merchant/webhooks/:id", tag: "Developer", summary: "Remove a webhook", access: "merchant" }, async ({ actor, params }) => { const [r] = await (await getDb()).update(s.webhooks).set({ active: false }).where(and(eq(s.webhooks.id, params.id!), eq(s.webhooks.merchantId, owner(actor)))).returning(); if (!r) throw notFound("Webhook"); return { ok: true }; });
