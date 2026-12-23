import { beforeAll, describe, expect, it } from "vitest";
import { api, BASE, boot, DEMO, signIn } from "./helpers";
import { getAuth } from "@/server/auth";
import { getDb } from "@/server/db/client";
import * as s from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { routes } from "@/server/api";
import { storage } from "@/server/adapters";

let a = "", b = "", staff = "", driver = "", dispatcher = "", admin = "", orderA = "", adrA = "", codeA = "";
beforeAll(async () => {
  await boot(); [a, b, staff, driver, dispatcher, admin] = await Promise.all([DEMO.merchant, "store-eg1@demo.daffa.example", DEMO.staff, DEMO.driver, DEMO.ops[1][2], DEMO.ops[0][2]].map((e) => signIn(e))) as [string, string, string, string, string, string];
  const o = (await api<{ items: { id: string; code: string }[] }>("GET", "/orders?limit=1", { cookie: a })).data.items[0]!; orderA = o.id; codeA = o.code; adrA = (await api<{ id: string }[]>("GET", "/addresses", { cookie: a })).data[0]!.id;
});
describe("tenant isolation", () => {
  it("hides another merchant's orders by ID and by code", async () => { for (const id of [orderA, codeA]) { expect((await api("GET", `/orders/${id}`, { cookie: b })).status).toBe(404); expect((await api("GET", `/orders/${id}/proof`, { cookie: b })).status).toBe(404); expect((await api("POST", `/orders/${id}/move`, { cookie: b, body: { to: "cancelled" } })).status).toBe(404); } });
  it("ignores a merchantId filter from a merchant", async () => { const mine = (await api<{ merchant: { id: string } }>("GET", "/me", { cookie: a })).data.merchant.id, r = await api<{ items: { merchantId: string }[] }>("GET", `/orders?merchantId=${mine}&limit=100`, { cookie: b }); expect(r.data.items.length).toBeGreaterThan(0); expect(r.data.items.every((x) => x.merchantId !== mine)).toBe(true); });
  it("blocks another merchant's address for edit, delete and ordering", async () => {
    const v = { label: "xx", contactName: "yy", phone: "01012345678", cityId: "cairo", line: "zzzz" }; expect((await api("PUT", `/addresses/${adrA}`, { cookie: b, body: v })).status).toBe(404); expect((await api("DELETE", `/addresses/${adrA}`, { cookie: b })).status).toBe(404);
    expect((await api("POST", "/orders", { cookie: b, body: { pickupAddressId: adrA, recipientName: "xx", recipientPhone: "01012345678", cityId: "cairo", addressLine: "abcd", contents: "xx", weightG: 100 } })).status).toBe(422);
  });
  it("never shows margin or payout to merchants, nor price or PIN to drivers", async () => { const m = (await api<Record<string, unknown>>("GET", `/orders/${orderA}`, { cookie: a })).data; expect(m.marginMinor).toBeUndefined(); expect(m.driverPayoutMinor).toBeUndefined(); const d = (await api<{ items: Record<string, unknown>[] }>("GET", "/orders", { cookie: driver })).data.items; expect(d.length).toBeGreaterThan(0); expect(d.every((x) => x.deliveryPin === undefined && x.priceMinor === 0 && x.marginMinor === undefined)).toBe(true); });
  it("keeps files private", async () => { const uid = (await api<{ id: string }>("GET", "/me", { cookie: driver })).data.id, key = `${uid}/f_test.png`; await storage.put(key, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]), "image/png"); expect((await api("GET", `/files/${key}`, { cookie: b })).status).toBe(404); expect((await api("GET", `/files/${key}`)).status).toBe(401); expect((await api("GET", `/files/..%2f..%2f.env.local`, { cookie: b })).status).toBe(404); await storage.remove(key); });
});
describe("roles", () => {
  it("denies every non-public route to a stranger", async () => { for (const r of routes.filter((x) => x.access !== "public")) { const p = r.path.replace(/:(\w+)\*?/g, "x"); expect([401, 429], `${r.method} ${p}`).toContain((await api(r.method, p, r.body ? { body: {} } : {})).status); } });
  it("denies every ops route to merchants and drivers", async () => { for (const r of routes.filter((x) => x.path.startsWith("/ops/"))) for (const c of [a, driver]) expect((await api(r.method, r.path.replace(/:\w+/g, "x"), { cookie: c, ...(r.body ? { body: {} } : {}) })).status, r.path).toBe(403); });
  it("separates dispatch, finance and admin", async () => { expect((await api("GET", "/ops/ledger", { cookie: dispatcher })).status).toBe(403); expect((await api("GET", "/ops/users", { cookie: dispatcher })).status).toBe(403); expect((await api("GET", "/ops/users", { cookie: admin })).status).toBe(200); });
  it("keeps staff away from keys, team and payments", async () => { expect((await api("GET", "/merchant/api-keys", { cookie: staff })).status).toBe(403); expect((await api("POST", "/merchant/topup", { cookie: staff, body: { amountMinor: 1000 } })).status).toBe(403); expect((await api("GET", "/orders", { cookie: staff })).status).toBe(200); });
  it("ignores a role sent at sign-up", async () => { const r = await (await getAuth()).handler(new Request(`${BASE}/api/auth/sign-up/email`, { method: "POST", headers: { "content-type": "application/json", origin: BASE }, body: JSON.stringify({ name: "Eve", email: "eve@example.com", password: "longpassword", role: "admin" }) })); const [u] = await (await getDb()).select().from(s.users).where(eq(s.users.email, "eve@example.com")); expect(u?.role ?? (r.ok ? "missing" : "merchant_owner")).toBe("merchant_owner"); });
  it("rejects cross-site writes", async () => expect((await api("POST", "/notifications/read", { cookie: a, headers: { origin: "https://evil.example" } })).status).toBe(403));
});
describe("API keys", () => {
  it("work for orders, are scoped, and die when revoked", async () => {
    const k = (await api<{ id: string; key: string }>("POST", "/merchant/api-keys", { cookie: a, body: { name: "shop" } })).data, h = { authorization: `Bearer ${k.key}` };
    expect((await api("GET", `/orders/${orderA}`, { headers: h })).status).toBe(200); expect((await api("GET", "/merchant/wallet", { headers: h })).status).toBe(403); expect((await api("GET", "/ops/board", { headers: h })).status).toBe(403);
    await api("DELETE", `/merchant/api-keys/${k.id}`, { cookie: a }); expect((await api("GET", "/orders", { headers: h })).status).toBe(401);
  });
});
