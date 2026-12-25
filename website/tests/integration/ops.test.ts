import { beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import { api, boot, DEMO, signIn } from "./helpers";
import { getDb } from "@/server/db/client";
import * as s from "@/server/db/schema";

type Tx = { id: string; kind: string; orderId: string | null; payoutId: string | null; reversed: boolean; entries: { kind: string; ownerId: string | null; owner: string | null; amountMinor: number; currency: string }[] };
type Ledger = { items: Tx[]; nextCursor: string | null; totals: { kind: string; currency: string; amountMinor: number }[] };
type Cash = { driverId: string; heldMinor: number; collections: { id: string; code: string; amountMinor: number }[] };
type Err = { error: { code: string } };
let admin = "", dispatcher = "", finance = "", merchant = "", driver = "", mid = "", did = "", adr = "";
beforeAll(async () => {
  await boot(); [admin, dispatcher, finance, merchant, driver] = (await Promise.all([DEMO.ops[0][2], DEMO.ops[1][2], DEMO.ops[2][2], DEMO.merchant, DEMO.driver].map((e) => signIn(e)))) as [string, string, string, string, string];
  mid = (await api<{ merchant: { id: string } }>("GET", "/me", { cookie: merchant })).data.merchant.id; did = (await api<{ driver: { id: string } }>("GET", "/me", { cookie: driver })).data.driver.id; adr = (await api<{ id: string }[]>("GET", "/addresses", { cookie: merchant })).data[0]!.id;
});
const ledger = async (q = "") => (await api<Ledger>("GET", `/ops/ledger?limit=100${q}`, { cookie: finance })).data;
const held = async () => (await api<Cash[]>("GET", "/ops/cod", { cookie: finance })).data.find((x) => x.driverId === did);
const reverse = (id: string) => api<Err>("POST", `/ops/ledger/${id}/reverse`, { cookie: finance, body: { memo: "Recorded by mistake" } });
async function deliver(codMinor = 60_000) {
  const o = (await api<{ id: string; code: string; deliveryPin: string }>("POST", "/orders", { cookie: merchant, body: { pickupAddressId: adr, recipientName: "Mona Ali", recipientPhone: "01012345678", cityId: "cairo", addressLine: "12 شارع النيل", lat: 30.06, lng: 31.25, contents: "كتب", weightG: 900, codMinor, vehicle: "bike" } })).data;
  expect((await api("POST", `/ops/orders/${o.id}/assign`, { cookie: dispatcher, body: { driverId: did, force: true } })).status).toBe(200);
  for (const b of [{ to: "picked_up" }, { to: "in_transit" }, { to: "out_for_delivery" }, { to: "delivered", proof: { type: "code", code: o.deliveryPin }, cashCollectedMinor: codMinor }]) expect((await api("POST", `/orders/${o.id}/move`, { cookie: driver, body: b })).status).toBe(200);
  return o;
}

describe("control room", () => {
  it("counts every country, whatever the filter, and narrows the rest", async () => {
    const b = (await api<{ countries: { code: string; open: number }[]; orders: { country: string; isDemo: boolean }[]; drivers: { country: string }[]; simulation: boolean }>("GET", "/ops/board?country=SA", { cookie: dispatcher })).data;
    expect(b.countries).toHaveLength(7); expect(b.countries.find((c) => c.code === "EG")!.open).toBeGreaterThan(0); expect(b.orders.length).toBeGreaterThan(0); expect([...b.orders, ...b.drivers].every((x) => x.country === "SA")).toBe(true); expect(b.orders[0]!.isDemo).toBe(true); expect(b.simulation).toBe(false);
  });
  it("says so while a simulation runs, and only an admin can start one", async () => {
    expect((await api("POST", "/ops/simulation", { cookie: dispatcher, body: { seconds: 30 } })).status).toBe(403); expect((await api("POST", "/ops/simulation", { cookie: admin, body: { seconds: 30 } })).status).toBe(200);
    expect((await api<{ simulation: boolean }>("GET", "/ops/board", { cookie: finance })).data.simulation).toBe(true); await api("POST", "/ops/simulation", { cookie: admin, body: { seconds: 0 } }); expect((await api<{ simulation: boolean }>("GET", "/ops/settings", { cookie: admin })).data.simulation).toBe(false);
  });
});
describe("separation of duties", () => {
  it("stops finance changing an order's status, and dispatch changing cash limits", async () => {
    const o = (await api<{ items: { id: string }[] }>("GET", "/orders?status=assigned&limit=1", { cookie: admin })).data.items[0]!; expect((await api("POST", `/orders/${o.id}/move`, { cookie: finance, body: { to: "confirmed" } })).status).toBe(403);
    expect((await api("PATCH", `/ops/drivers/${did}`, { cookie: dispatcher, body: { cashLimitMinor: 1 } })).status).toBe(403); expect((await api("PATCH", `/ops/drivers/${did}`, { cookie: finance, body: { maxOrders: 3 } })).status).toBe(403); expect((await api("PATCH", `/ops/drivers/${did}`, { cookie: dispatcher, body: {} })).status).toBe(422);
    expect((await api("PATCH", `/ops/drivers/${did}`, { cookie: dispatcher, body: { maxOrders: 30 } })).status).toBe(200); expect((await api("PATCH", `/ops/drivers/${did}`, { cookie: finance, body: { cashLimitMinor: 90_000_000 } })).status).toBe(200);
    const d = (await api<{ maxOrders: number; cashLimitMinor: number; owedMinor: number }>("GET", `/ops/drivers/${did}`, { cookie: finance })).data; expect([d.maxOrders, d.cashLimitMinor]).toEqual([30, 90_000_000]); expect(d.owedMinor).toBeGreaterThan(0);
    expect((await api("POST", `/ops/drivers/${did}/status`, { cookie: dispatcher, body: { status: "suspended" } })).status).toBe(422);
  });
  it("invites colleagues, once per email, as an admin only", async () => {
    const body = { email: "New.Dispatcher@example.com", name: "Nour", role: "dispatcher" }; expect((await api("POST", "/ops/users", { cookie: dispatcher, body })).status).toBe(403); expect((await api("POST", "/ops/users", { cookie: admin, body: { ...body, role: "driver" } })).status).toBe(422);
    expect((await api("POST", "/ops/users", { cookie: admin, body })).status).toBe(201); expect((await api("POST", "/ops/users", { cookie: admin, body })).status).toBe(409);
    const [u] = await (await getDb()).select().from(s.users).where(eq(s.users.email, "new.dispatcher@example.com")); expect(u?.role).toBe("dispatcher"); expect(await (await getDb()).select().from(s.sessions).where(eq(s.sessions.userId, u!.id))).toHaveLength(0);
  });
});
describe("merchants and audit", () => {
  it("shows one merchant with people, balance and orders", async () => {
    const m = (await api<{ name: string; people: { role: string }[]; addresses: unknown[]; orders: { merchantId: string }[]; wallet: { netMinor: number } }>("GET", `/ops/merchants/${mid}`, { cookie: finance })).data; expect(m.people.map((p) => p.role).sort()).toEqual(["owner", "staff"]); expect(m.addresses).toHaveLength(1); expect(m.orders.every((o) => o.merchantId === mid)).toBe(true);
    expect((await api("GET", "/ops/merchants/none", { cookie: finance })).status).toBe(404); expect((await api("GET", `/ops/merchants/${mid}`, { cookie: merchant })).status).toBe(403);
  });
  it("pages the audit log without gaps or repeats", async () => {
    const seen: string[] = []; let c: string | null = ""; do { const r: { items: { id: string }[]; nextCursor: string | null } = (await api<{ items: { id: string }[]; nextCursor: string | null }>("GET", `/ops/audit?limit=7${c ? `&cursor=${c}` : ""}`, { cookie: admin })).data; seen.push(...r.items.map((x) => x.id)); c = r.nextCursor; } while (c);
    expect(new Set(seen).size).toBe(seen.length); expect(seen).toHaveLength((await (await getDb()).select({ id: s.auditLogs.id }).from(s.auditLogs)).length);
  });
  it("records who published a testimonial", async () => {
    const t = (await api<{ id: string }>("POST", "/ops/testimonials", { cookie: admin, body: { authorName: "Test", authorRole: "Owner", quoteAr: "نص تجريبي للاختبار", quoteEn: "A quote for the test", consent: true } })).data; expect((await api<unknown[]>("GET", "/testimonials")).data).toHaveLength(0);
    await api("PATCH", `/ops/testimonials/${t.id}`, { cookie: admin, body: { published: true } }); expect((await api<unknown[]>("GET", "/testimonials")).data).toHaveLength(1);
    await api("DELETE", `/ops/testimonials/${t.id}`, { cookie: admin }); const log = (await api<{ items: { action: string }[] }>("GET", "/ops/audit?entity=testimonial", { cookie: admin })).data.items.map((x) => x.action); expect(log).toEqual(["testimonial.delete", "testimonial.publish", "testimonial.create"]);
  });
});
describe("ledger", () => {
  it("filters by kind and party name, names every party and pages", async () => {
    const all = await ledger(); expect(all.items.every((t) => t.entries.reduce((a, e) => a + e.amountMinor, 0) === 0)).toBe(true); expect(all.items.every((t) => t.entries.every((e) => !e.ownerId || e.owner))).toBe(true);
    expect((await ledger("&kind=deposit")).items.every((t) => t.kind === "deposit")).toBe(true); expect((await ledger("&currency=SAR")).items.every((t) => t.entries.every((e) => e.currency === "SAR"))).toBe(true);
    const name = all.items.flatMap((t) => t.entries).find((e) => e.kind === "merchant_payable")!.owner!, some = await ledger(`&q=${encodeURIComponent(name)}`); expect(some.items.length).toBeGreaterThan(0); expect(some.items.every((t) => t.entries.some((e) => e.owner === name))).toBe(true);
    const p1 = (await api<Ledger>("GET", "/ops/ledger?limit=2", { cookie: finance })).data, p2 = (await api<Ledger>("GET", `/ops/ledger?limit=2&cursor=${p1.nextCursor}`, { cookie: finance })).data; expect([...p1.items, ...p2.items].map((t) => t.id)).toEqual(all.items.slice(0, 4).map((t) => t.id));
  });
  it("gives cash back to the driver when a deposit is reversed, and lets it be deposited again", async () => {
    const o = await deliver(), c = (await held())!.collections.find((x) => x.code === o.code)!, before = (await held())!.heldMinor, dep = { driverId: did, collectionIds: [c.id], countedMinor: c.amountMinor };
    const d = await api<{ transactionId: string }>("POST", "/ops/cod/deposit", { cookie: finance, body: dep }); expect(d.status).toBe(200); expect((await held())?.heldMinor ?? 0).toBe(before - c.amountMinor);
    // The parcel itself cannot be reversed while its cash sits with us.
    const delivery = (await ledger("&kind=delivery")).items.find((t) => t.orderId === o.id)!; const no = await reverse(delivery.id); expect([no.status, no.data.error.code]).toEqual([409, "cash_moved"]);
    expect((await reverse(d.data.transactionId)).status).toBe(201); expect((await held())!.heldMinor).toBe(before); expect((await reverse(d.data.transactionId)).status).toBe(409); expect((await ledger("&kind=deposit")).items.find((t) => t.id === d.data.transactionId)!.reversed).toBe(true);
    expect((await api("POST", "/ops/cod/deposit", { cookie: finance, body: dep })).status).toBe(200);
  });
  it("keeps the masked destination of a payout after the merchant changes account", async () => {
    const db = await getDb(), set = (iban: string) => db.update(s.merchants).set({ payoutMethod: { kind: "bank", holderName: "Test", bankName: "NBE", iban } }).where(eq(s.merchants.id, mid));
    const id = "pay_dest_test"; await db.insert(s.payouts).values({ id, party: "merchant", partyId: mid, currency: "EGP", amountMinor: 100, statement: { orderIds: [], codMinor: 100, feesMinor: 0 } });
    await set("EG380019000500000000263180002"); expect((await api("POST", `/ops/payouts/${id}/paid`, { cookie: finance, body: { reference: "BANK-D" } })).status).toBe(200); await set("EG000000000000000000000009999");
    const [row] = await db.select().from(s.payouts).where(eq(s.payouts.id, id)); expect(row!.statement.paidTo).toBe("NBE · EG38••••0002");
    expect((await reverse((await ledger("&kind=payout")).items.find((t) => t.payoutId === id)!.id)).status).toBe(201);
  });
  it("puts a reversed payout back on the merchant's balance", async () => {
    const o = await deliver(80_000), c = (await held())!.collections.find((x) => x.code === o.code)!; const d = await api<{ transactionId: string }>("POST", "/ops/cod/deposit", { cookie: finance, body: { driverId: did, collectionIds: [c.id], countedMinor: c.amountMinor } });
    const ready = async () => (await api<{ due: { partyId: string; amountMinor: number }[] }>("GET", "/ops/payouts?party=merchant", { cookie: finance })).data.due.find((x) => x.partyId === mid)?.amountMinor ?? 0, was = await ready(); expect(was).toBeGreaterThan(0);
    const p = (await api<{ id: string }>("POST", "/ops/payouts", { cookie: finance, body: { party: "merchant", partyId: mid } })).data; await api("POST", `/ops/payouts/${p.id}/paid`, { cookie: finance, body: { reference: "BANK-9" } }); expect(await ready()).toBe(0);
    const blocked = await reverse(d.data.transactionId); expect([blocked.status, blocked.data.error.code]).toEqual([409, "already_settled"]);
    expect((await reverse((await ledger("&kind=payout")).items.find((t) => t.payoutId === p.id)!.id)).status).toBe(201); expect(await ready()).toBe(was); const [row] = await (await getDb()).select().from(s.payouts).where(eq(s.payouts.id, p.id)); expect(row!.status).toBe("failed");
    expect(await (await getDb()).select().from(s.codCollections).where(and(eq(s.codCollections.orderId, o.id), eq(s.codCollections.status, "deposited")))).toHaveLength(1);
  });
  it("takes a reversed delivery out of the driver's cash", async () => {
    const o = await deliver(50_000), before = (await held())!.heldMinor, t = (await ledger("&kind=delivery")).items.find((x) => x.orderId === o.id)!; expect((await reverse(t.id)).status).toBe(201); expect((await held())?.heldMinor ?? 0).toBe(before - 50_000);
  });
});
