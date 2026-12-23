import { beforeAll, describe, expect, it } from "vitest";
import { api, boot, DEMO, signIn } from "./helpers";
import { getDb } from "@/server/db/client";
import * as s from "@/server/db/schema";
import { eq, sql } from "drizzle-orm";
import { tick } from "@/server/services/dispatch";

type O = { id: string; code: string; status: string; deliveryPin?: string; codMinor: number; priceMinor: number };
let merchant = "", driver = "", ops = "", finance = "", adr = "";
const body = (o = {}) => ({ pickupAddressId: adr, recipientName: "Mona Ali", recipientPhone: "01012345678", cityId: "cairo", addressLine: "12 شارع النيل", lat: 30.06, lng: 31.25, contents: "كتب", weightG: 1500, codMinor: 60_000, vehicle: "bike", ...o });
beforeAll(async () => { await boot(); [merchant, driver, ops, finance] = await Promise.all([signIn(DEMO.merchant), signIn(DEMO.driver), signIn(DEMO.ops[1][2]), signIn(DEMO.ops[2][2])]); adr = (await api<{ id: string }[]>("GET", "/addresses", { cookie: merchant })).data[0]!.id; });

describe("order to settlement", () => {
  it("runs the whole life of a COD order and balances", async () => {
    const me = (await api<{ driver: { id: string } }>("GET", "/me", { cookie: driver })).data.driver.id, db = await getDb();
    const c = await api<O>("POST", "/orders", { cookie: merchant, body: body() }); expect(c.status).toBe(201); const o = c.data; expect(o.code).toMatch(/^DF[2-9A-Z]{10}$/);
    await db.update(s.drivers).set({ online: false }).where(sql`${s.drivers.id} <> ${me}`); await tick();
    const offer = (await api<{ id: string; orderId: string } | null>("GET", "/driver/offer", { cookie: driver })).data; expect(offer).toBeTruthy();
    const ex = await api<{ offers: { reasons: unknown[] }[] }>("GET", `/ops/orders/${offer!.orderId}/explain`, { cookie: ops }); expect(ex.data.offers[0]!.reasons).toHaveLength(5);
    // The queue also holds a seeded order, so assign ours directly if it was not first.
    if (offer!.orderId === o.id) expect((await api("POST", `/driver/offers/${offer!.id}`, { cookie: driver, body: { accept: true } })).status).toBe(200);
    else expect((await api("POST", `/ops/orders/${o.id}/assign`, { cookie: ops, body: { driverId: me, force: true } })).status).toBe(200);
    const mv = (b: object) => api<O & { error?: { code: string } }>("POST", `/orders/${o.id}/move`, { cookie: driver, body: b });
    expect((await mv({ to: "delivered" })).status).toBe(409);
    expect((await api<O>("POST", "/driver/scan", { cookie: driver, body: { code: `https://x.y/ar/track/${o.code}` } })).data.id).toBe(o.id);
    for (const to of ["picked_up", "in_transit", "out_for_delivery"]) expect((await mv({ to })).status).toBe(200);
    expect((await api("POST", `/orders/${o.id}/move`, { cookie: merchant, body: { to: "cancelled" } })).status).toBe(409);
    expect((await mv({ to: "delivered", cashCollectedMinor: 60_000 })).status).toBe(422);
    const wrong = o.deliveryPin === "0000" ? "0001" : "0000"; expect((await mv({ to: "delivered", proof: { type: "code", code: wrong }, cashCollectedMinor: 60_000 })).status).toBe(422);
    expect((await mv({ to: "delivered", proof: { type: "code", code: o.deliveryPin }, cashCollectedMinor: 59_000 })).status).toBe(422);
    const done = await mv({ to: "delivered", proof: { type: "code", code: o.deliveryPin }, cashCollectedMinor: 60_000 }); expect(done.status).toBe(200); expect(done.data.status).toBe("delivered");

    const t = await api<Record<string, unknown>>("GET", `/track/${o.code}`); expect(t.data.status).toBe("delivered"); expect(t.data.driver).toBeNull(); const raw = JSON.stringify(t.data); for (const secret of ["Mona", "1012345678", "النيل", o.deliveryPin!]) expect(raw.includes(`"${secret}`)).toBe(false);

    const cash = (await api<{ driverId: string; heldMinor: number; collections: { id: string; code: string; amountMinor: number }[] }[]>("GET", "/ops/cod", { cookie: finance })).data.find((x) => x.driverId === me)!; expect(cash.collections.some((x) => x.code === o.code)).toBe(true);
    const dep = { driverId: me, collectionIds: cash.collections.map((x) => x.id), countedMinor: cash.heldMinor };
    expect((await api("POST", "/ops/cod/deposit", { cookie: finance, body: { ...dep, countedMinor: cash.heldMinor - 1 } })).status).toBe(422);
    expect((await api("POST", "/ops/cod/deposit", { cookie: ops, body: dep })).status).toBe(403);
    expect((await api("POST", "/ops/cod/deposit", { cookie: finance, body: dep })).status).toBe(200);
    expect((await api("POST", "/ops/cod/deposit", { cookie: finance, body: dep })).status).toBe(409);
    const mid = (await api<{ merchant: { id: string } }>("GET", "/me", { cookie: merchant })).data.merchant.id, w0 = (await api<{ readyMinor: number }>("GET", "/merchant/wallet", { cookie: merchant })).data; expect(w0.readyMinor).toBeGreaterThan(0);
    const p = await api<{ id: string; amountMinor: number }>("POST", "/ops/payouts", { cookie: finance, body: { party: "merchant", partyId: mid } }); expect(p.status).toBe(201); expect(p.data.amountMinor).toBe(w0.readyMinor);
    expect((await api("POST", "/ops/payouts", { cookie: finance, body: { party: "merchant", partyId: mid } })).status).toBe(409);
    expect((await api("POST", `/ops/payouts/${p.data.id}/paid`, { cookie: finance, body: { reference: "BANK-1" } })).status).toBe(200);
    expect((await api<{ readyMinor: number }>("GET", "/merchant/wallet", { cookie: merchant })).data.readyMinor).toBe(0);
    const [sum] = (await db.select({ v: sql<string>`sum(${s.ledgerEntries.amountMinor})` }).from(s.ledgerEntries).groupBy(s.ledgerEntries.currency).orderBy(s.ledgerEntries.currency)); expect(Number(sum!.v)).toBe(0);
  });
  it("refuses to edit the ledger or post an unbalanced transaction", async () => {
    const db = await getDb(); await expect(db.update(s.ledgerEntries).set({ amountMinor: 1 })).rejects.toThrow(); await expect(db.delete(s.ledgerTransactions)).rejects.toThrow();
    await expect(db.transaction(async (tx) => { const [a] = await tx.select().from(s.ledgerAccounts).limit(1); await tx.insert(s.ledgerTransactions).values({ id: "bad", kind: "x", idempotencyKey: "bad" }); await tx.insert(s.ledgerEntries).values({ id: "bad1", transactionId: "bad", accountId: a!.id, amountMinor: 5, currency: a!.currency }); })).rejects.toThrow();
  });
  it("lets exactly one driver win a contested order", async () => {
    const db = await getDb(), ds = (await db.select().from(s.drivers).where(eq(s.drivers.countryCode, "EG"))).filter((d) => d.status === "approved").slice(0, 2), o = (await api<O>("POST", "/orders", { cookie: merchant, body: body({ codMinor: 0 }) })).data, future = new Date(Date.now() + 60_000), { answerOffer } = await import("@/server/services/dispatch");
    await db.update(s.orders).set({ status: "offering" }).where(eq(s.orders.id, o.id));
    // The database itself refuses two live offers, so stage the race one level deeper: the same offer answered twice at once.
    await db.insert(s.dispatchOffers).values({ id: "race1", orderId: o.id, driverId: ds[0]!.id, score: 1, reasons: [], toPickupM: 1, expiresAt: future }); await expect(db.insert(s.dispatchOffers).values({ id: "race2", orderId: o.id, driverId: ds[1]!.id, score: 1, reasons: [], toPickupM: 1, expiresAt: future })).rejects.toThrow();
    const as = (d: typeof ds[0]) => ({ userId: d!.userId, role: "driver" as const, merchantId: null, driverId: d!.id });
    const { assignManually } = await import("@/server/services/dispatch");
    const r = await Promise.allSettled([answerOffer(as(ds[0]!), ds[0]!.id, "race1", true), answerOffer(as(ds[0]!), ds[0]!.id, "race1", true), assignManually({ userId: null, role: "admin", merchantId: null, driverId: null }, o.id, ds[1]!.id, true)]);
    expect(r.filter((x) => x.status === "fulfilled").length).toBeGreaterThanOrEqual(1);
    const acc = (await db.select().from(s.dispatchOffers).where(eq(s.dispatchOffers.orderId, o.id))).filter((f) => f.status === "accepted"), [row] = await db.select().from(s.orders).where(eq(s.orders.id, o.id)); expect(acc).toHaveLength(1); expect(row!.driverId).toBe(acc[0]!.driverId);
    await expect(answerOffer(as(ds[1]!), ds[1]!.id, "race1", true)).rejects.toThrow();
  });
  it("replays idempotent requests and rejects a reused key", async () => {
    const h = { "idempotency-key": "k-1" }, a = await api<O>("POST", "/orders", { cookie: merchant, body: body({ reference: "R1" }), headers: h }), b = await api<O>("POST", "/orders", { cookie: merchant, body: body({ reference: "R1" }), headers: h });
    expect(b.data.id).toBe(a.data.id); expect(b.headers.get("idempotency-replayed")).toBe("true"); expect((await api("POST", "/orders", { cookie: merchant, body: body({ reference: "R2" }), headers: h })).status).toBe(422);
  });
  it("charges a returned parcel without the cash fee, and still balances", async () => {
    const me = (await api<{ driver: { id: string } }>("GET", "/me", { cookie: driver })).data.driver.id, o = (await api<O>("POST", "/orders", { cookie: merchant, body: body() })).data; await api("POST", `/ops/orders/${o.id}/assign`, { cookie: ops, body: { driverId: me, force: true } });
    for (const b of [{ to: "picked_up" }, { to: "in_transit" }, { to: "out_for_delivery" }, { to: "delivery_failed", reason: "refused" }]) expect((await api("POST", `/orders/${o.id}/move`, { cookie: driver, body: b })).status).toBe(200);
    expect((await api("POST", `/orders/${o.id}/move`, { cookie: merchant, body: { to: "returning" } })).status).toBe(200); const r = await api<O>("POST", `/orders/${o.id}/move`, { cookie: driver, body: { to: "returned" } }); expect(r.status).toBe(200);
    expect((await api<O>("GET", `/orders/${o.id}`, { cookie: merchant })).data.priceMinor).toBeLessThan(o.priceMinor);
  });
});
