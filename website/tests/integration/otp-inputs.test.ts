import { beforeAll, describe, expect, it } from "vitest";
import { api, BASE, boot, DEMO, signIn } from "./helpers";
import { getAuth, issueOtp, checkOtp } from "@/server/auth";
import { getDb } from "@/server/db/client";
import * as s from "@/server/db/schema";
import { eq } from "drizzle-orm";
import { openapi, routes } from "@/server/api";

let a = "", admin = "", adrA = "";
beforeAll(async () => { await boot(); [a, admin] = await Promise.all([signIn(DEMO.merchant), signIn(DEMO.ops[0][2])]); adrA = (await api<{ id: string }[]>("GET", "/addresses", { cookie: a })).data[0]!.id; });
describe("OTP", () => {
  const p = "+201055555555";
  it("is stored hashed, single use, and locks after 5 wrong tries", async () => {
    await issueOtp(p, "123456"); const db = await getDb(), [r] = await db.select().from(s.otpCodes).where(eq(s.otpCodes.phone, p)); expect(r!.codeHash).not.toContain("123456"); expect(r!.codeHash).toHaveLength(64);
    expect(await checkOtp(p, "123456")).toBe(true); expect(await checkOtp(p, "123456")).toBe(false); await issueOtp(p, "222222"); for (let i = 0; i < 5; i++) expect(await checkOtp(p, "000000")).toBe(false); expect(await checkOtp(p, "222222")).toBe(false);
  });
  it("limits sends and expires", async () => { await issueOtp(p, "333333"); await issueOtp(p, "444444"); await expect(issueOtp(p, "555555")).rejects.toThrow(); const db = await getDb(), q = "+201066666666"; await issueOtp(q, "777777"); await db.update(s.otpCodes).set({ expiresAt: new Date(Date.now() - 1) }).where(eq(s.otpCodes.phone, q)); expect(await checkOtp(q, "777777")).toBe(false); });
  it("signs a person in end to end, leaving no plaintext code in the database", async () => {
    const auth = await getAuth(), post = (path: string, body: object) => auth.handler(new Request(`${BASE}/api/auth${path}`, { method: "POST", headers: { "content-type": "application/json", origin: BASE }, body: JSON.stringify(body) })), phone = "+201077777777";
    expect((await post("/phone-number/send-otp", { phoneNumber: phone })).status).toBe(200); const code = /^\d{6}/.exec((globalThis as unknown as { __lastSms: Record<string, string> }).__lastSms[phone]!)![0]; const v = await (await getDb()).select().from(s.verifications); expect(v.some((x) => x.value.includes(code))).toBe(false);
    expect((await post("/phone-number/verify", { phoneNumber: phone, code: code === "000000" ? "111111" : "000000" })).status).toBeGreaterThanOrEqual(400); const ok = await post("/phone-number/verify", { phoneNumber: phone, code }); expect(ok.status).toBe(200); expect(ok.headers.getSetCookie().length).toBeGreaterThan(0);
  });
});
describe("inputs and docs", () => {
  it("bulk import reports each bad cell and creates the good rows", async () => {
    const csv = `recipient_name,recipient_phone,city,address,contents,weight_kg,cod\n"Mona, Ali",01012345678,القاهرة,12 Nile St,books,1.5,250.50\nAli,123,Cairo,1 A St,x1,2,0\nOmar,01012345679,Paris,1 A Street,toys,abc,1.234`, r = await api<{ created: unknown[]; errors: { row: number; column: string }[] }>("POST", "/orders/bulk", { cookie: a, body: { pickupAddressId: adrA, csv } });
    expect(r.data.created).toHaveLength(1); expect(r.data.errors.filter((e) => e.row === 3).map((e) => e.column)).toContain("recipient_phone"); expect(r.data.errors.filter((e) => e.row === 4).map((e) => e.column).sort()).toEqual(["city", "cod", "weight_kg"]);
  });
  it("paginates without gaps or repeats", async () => { const all = (await api<{ items: { id: string }[] }>("GET", "/orders?limit=100", { cookie: admin })).data.items.map((x) => x.id), got: string[] = []; let c: string | null = ""; while (c !== null) { const r: { data: { items: { id: string }[]; nextCursor: string | null } } = await api("GET", `/orders?limit=3${c ? `&cursor=${c}` : ""}`, { cookie: admin }); got.push(...r.data.items.map((x) => x.id)); c = r.data.nextCursor; } expect(got).toEqual(all); });
  it("returns consistent errors", async () => { const r = await api<{ error: { code: string; fields: Record<string, string>; requestId: string } }>("POST", "/contact", { body: { name: "A" } }); expect(r.status).toBe(422); expect(r.data.error.requestId).toBeTruthy(); expect(Object.keys(r.data.error.fields)).toContain("email"); });
  it("documents every route", () => { const d = openapi(); expect(Object.values(d.paths).reduce((n, p) => n + Object.keys(p).length, 0)).toBe(routes.length); });
  it("deletes an account and its personal data", async () => {
    const auth = await getAuth(), r = await auth.handler(new Request(`${BASE}/api/auth/sign-up/email`, { method: "POST", headers: { "content-type": "application/json", origin: BASE }, body: JSON.stringify({ name: "Gone Soon", email: "gone@example.com", password: "longpassword" }) })), cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
    expect((await api("POST", "/me/merchant", { cookie, body: { storeName: "Shop", country: "KW", phone: "51234567" } })).status).toBe(201); expect((await api("DELETE", "/me", { cookie })).status).toBe(200); expect((await api("GET", "/me", { cookie })).status).toBe(401);
    const db = await getDb(); expect((await db.select().from(s.users).where(eq(s.users.email, "gone@example.com")))).toHaveLength(0);
  });
});
