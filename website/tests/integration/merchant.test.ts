import { beforeAll, describe, expect, it } from "vitest";
import { desc, eq, sql } from "drizzle-orm";
import { api, boot, DEMO, signIn } from "./helpers";
import { normalizeIban, normalizeNationalAddress, type OrderDTO, type PayoutMethodDTO } from "@/contract";
import { getAuth } from "@/server/auth";
import { getDb, migrateDb } from "@/server/db/client";
import * as s from "@/server/db/schema";
import { nextMorning } from "@/server/util";
import { tick } from "@/server/services/dispatch";

type Fail = { error: { code: string; message: string; fields?: Record<string, string> } };
let eg = "", staff = "", driver = "", dispatcher = "", finance = "", sa = "", egAdr = "", saAdr = "";
const order = (o = {}) => ({ pickupAddressId: egAdr, recipientName: "Mona Ali", recipientPhone: "01012345678", cityId: "cairo", addressLine: "12 شارع النيل", contents: "كتب", weightG: 1500, vehicle: "bike", ...o });
const saudi = (o = {}) => order({ pickupAddressId: saAdr, recipientPhone: "0501234567", cityId: "riyadh", ...o });
const home = async (cookie: string) => (await api<{ id: string }[]>("GET", "/addresses", { cookie })).data[0]!.id;
beforeAll(async () => { await boot(); [eg, staff, driver, dispatcher, finance, sa] = await Promise.all([DEMO.merchant, DEMO.staff, DEMO.driver, DEMO.ops[1][2], DEMO.ops[2][2], "store-sa0@demo.daffa.example"].map((e) => signIn(e))) as [string, string, string, string, string, string]; [egAdr, saAdr] = [await home(eg), await home(sa)]; });

describe("payout destination", () => {
  const IBAN = "EG380019000500000000263180002", bank = { kind: "bank", holderName: "Mona Ali", bankName: "بنك تجريبي", iban: "eg38 0019 0005 0000 0000 2631 80002" };
  it("checks country, length and checksum of an IBAN", () => { expect(normalizeIban("SA03 8000 0000 6080 1016 7519")).toBe("SA0380000000608010167519"); for (const x of ["SA0380000000608010167518", "SA038000000060801016751", "GB82WEST12345698765432", "", "SA"]) expect(normalizeIban(x)).toBeNull(); });
  it("lets only the owner set it, and masks it for everybody except the owner and finance", async () => {
    expect((await api("PUT", "/me/payout-method", { cookie: staff, body: bank })).status).toBe(403); expect((await api("PUT", "/me/payout-method", { cookie: finance, body: bank })).status).toBe(403);
    expect((await api<Fail>("PUT", "/me/payout-method", { cookie: eg, body: { ...bank, iban: "EG380019000500000000263180003" } })).data.error.fields).toHaveProperty("iban");
    expect((await api<PayoutMethodDTO>("PUT", "/me/payout-method", { cookie: eg, body: bank })).data.method).toMatchObject({ iban: IBAN });
    const id = (await api<{ merchant: { id: string } }>("GET", "/me", { cookie: eg })).data.merchant.id, see = async (path: string, cookie: string) => JSON.stringify((await api("GET", path, { cookie })).data);
    expect(await see("/me/payout-method", eg)).toContain(IBAN); expect(await see(`/ops/payout-method?party=merchant&partyId=${id}`, finance)).toContain(IBAN); expect(await see(`/ops/merchants/${id}`, finance)).toContain(IBAN);
    for (const [path, cookie] of [["/me/payout-method", staff], ["/merchant/profile", staff], [`/ops/payout-method?party=merchant&partyId=${id}`, dispatcher], [`/ops/merchants/${id}`, dispatcher]] as const) { const x = await see(path, cookie); expect(x.length).toBeGreaterThan(20); expect(x).not.toContain(IBAN); }
    const [log] = await (await getDb()).select().from(s.auditLogs).where(eq(s.auditLogs.action, "payout_method.update")).orderBy(desc(s.auditLogs.createdAt)).limit(1); expect(log!.entityId).toBe(id); expect(JSON.stringify(log!.after)).not.toContain(IBAN);
    // In the database itself the account is unreadable, and one saved before encryption is encrypted by the next setup.
    const db = await getDb(), raw = async () => JSON.stringify(await db.execute(sql`select payout_method from merchants where id = ${id}`)); expect(await raw()).toContain("enc:v1:"); expect(await raw()).not.toContain("26318");
    await db.execute(sql`update merchants set payout_method = ${JSON.stringify({ kind: "bank", holderName: "Mona Ali", bankName: "NBE", iban: IBAN })}::jsonb where id = ${id}`); expect(await raw()).toContain(IBAN); expect(await see("/me/payout-method", eg)).toContain(IBAN);
    await migrateDb(); expect(await raw()).not.toContain("26318"); expect(await see("/me/payout-method", eg)).toContain(IBAN);
  });
  it("works for a driver with a mobile wallet", async () => {
    expect((await api("PUT", "/me/payout-method", { cookie: driver, body: { kind: "wallet", holderName: "Karim Adel", phone: "123456" } })).status).toBe(422);
    expect((await api<PayoutMethodDTO>("PUT", "/me/payout-method", { cookie: driver, body: { kind: "wallet", holderName: "Karim Adel", phone: "01012345678" } })).data).toMatchObject({ canEdit: true, method: { kind: "wallet", phone: "+201012345678" } });
  });
});
describe("team invitation", () => {
  it("creates a person who can only get in through the emailed link", async () => {
    const email = "new.staff@example.com", { data } = await api<{ id: string }>("POST", "/merchant/team", { cookie: eg, body: { name: "Nour", email: "New.Staff@example.com" } }), db = await getDb();
    expect(await db.select().from(s.sessions).where(eq(s.sessions.userId, data.id))).toHaveLength(0); expect((await api<{ email: string }[]>("GET", "/merchant/team", { cookie: eg })).data.map((x) => x.email)).toContain(email);
    const [v] = await db.select().from(s.verifications).where(eq(s.verifications.value, data.id)); await (await getAuth()).api.resetPassword({ body: { token: v!.identifier.replace("reset-password:", ""), newPassword: "Staff-pass-2026" } });
    expect((await api<{ role: string }>("GET", "/me", { cookie: await signIn(email, "Staff-pass-2026") })).data.role).toBe("merchant_staff");
  });
});
describe("Saudi national address", () => {
  it("normalises the short form", () => { expect(normalizeNationalAddress(" rhma 3184 ")).toBe("RHMA3184"); expect(normalizeNationalAddress("RHMA٣١٨٤")).toBe("RHMA3184"); for (const x of ["RHM3184", "RHMA318", "3184RHMA", ""]) expect(normalizeNationalAddress(x)).toBeNull(); });
  it("is required to confirm, but not to draft", async () => {
    for (const nationalAddress of [undefined, "12"]) { const r = await api<Fail>("POST", "/orders", { cookie: sa, body: saudi({ nationalAddress }) }); expect(r.status).toBe(422); expect(r.data.error.fields).toEqual({ nationalAddress: "national_address" }); }
    const ok = await api<OrderDTO>("POST", "/orders", { cookie: sa, body: saudi({ nationalAddress: "rhma3184" }) }); expect(ok.status).toBe(201); expect(ok.data.nationalAddress).toBe("RHMA3184");
    const draft = (await api<OrderDTO>("POST", "/orders", { cookie: sa, body: saudi({ confirm: false }) })).data; expect(draft.nationalAddress).toBeNull();
    expect((await api("POST", `/orders/${draft.id}/move`, { cookie: sa, body: { to: "confirmed" } })).status).toBe(422);
    expect((await api<OrderDTO>("POST", `/orders/${draft.id}/move`, { cookie: sa, body: { to: "confirmed", nationalAddress: "RAGA2929" } })).data).toMatchObject({ status: "confirmed", nationalAddress: "RAGA2929" });
    expect(JSON.stringify((await api("GET", `/track/${ok.data.code}`)).data)).not.toContain("RHMA3184");
  });
  it("is checked for every CSV row and ignored outside Saudi Arabia", async () => {
    const csv = "recipient_name,recipient_phone,city,address,contents,weight_kg,national_address\nسارة علي,0501234567,Riyadh,12 شارع العليا,كتب,1,rhma3184\nنورة علي,0501234567,Riyadh,14 شارع العليا,كتب,1,\n", r = await api<{ created: { row: number }[]; errors: object[] }>("POST", "/orders/bulk", { cookie: sa, body: { pickupAddressId: saAdr, csv } });
    expect(r.data.created).toHaveLength(1); expect(r.data.errors).toEqual([{ row: 3, column: "national_address", message: "national_address" }]);
    expect((await api<OrderDTO>("POST", "/orders", { cookie: eg, body: order({ nationalAddress: "RHMA3184" }) })).data.nationalAddress).toBeNull();
  });
});
describe("next-day orders", () => {
  it("means 09:00 tomorrow on the local clock, across midnight and clock changes", () => {
    expect(nextMorning("Asia/Riyadh", new Date("2026-12-24T10:00:00Z")).toISOString()).toBe("2026-12-25T06:00:00.000Z");
    expect(nextMorning("Asia/Riyadh", new Date("2026-12-24T22:00:00Z")).toISOString()).toBe("2026-12-26T06:00:00.000Z");
    // Egypt moves to UTC+3 on the last Friday of April.
    expect(nextMorning("Africa/Cairo", new Date("2026-04-23T10:00:00Z")).toISOString()).toBe("2026-04-24T06:00:00.000Z"); expect(nextMorning("Africa/Cairo", new Date("2026-12-24T10:00:00Z")).toISOString()).toBe("2026-12-25T07:00:00.000Z");
  });
  it("waits for the morning unless a time was chosen", async () => {
    const due = nextMorning("Africa/Cairo").toISOString(), at = new Date(Date.now() + 3 * 86_400_000).toISOString(), post = async (o: object) => (await api<OrderDTO>("POST", "/orders", { cookie: eg, body: order({ service: "next_day", ...o }) })).data;
    const o = await post({}); expect(o.scheduledFor).toBe(due); expect((await post({ scheduledFor: at })).scheduledFor).toBe(at);
    const d = await post({ confirm: false }); expect(d.scheduledFor).toBeNull(); expect((await api<OrderDTO>("POST", `/orders/${d.id}/move`, { cookie: eg, body: { to: "confirmed" } })).data.scheduledFor).toBe(due);
    // Dispatch starts two hours early, and 09:00 tomorrow is never closer than eight.
    await tick(); expect(await (await getDb()).select().from(s.dispatchOffers).where(eq(s.dispatchOffers.orderId, o.id))).toHaveLength(0);
  });
});
