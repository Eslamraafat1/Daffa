import { createHmac } from "node:crypto";
import { createServer, type IncomingHttpHeaders, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sql } from "drizzle-orm";
import { api, boot, DEMO, signIn } from "./helpers";
import { getDb, migrateDb } from "@/server/db/client";
import { deliverWebhooks } from "@/server/services/core";

/** A real shop server: it receives the call and checks the signature the way our guide tells merchants to. */
describe("webhooks", () => {
  let store: Server, url = "", cookie = ""; const got: { headers: IncomingHttpHeaders; body: string }[] = [];
  beforeAll(async () => {
    await boot(); cookie = await signIn(DEMO.merchant);
    store = createServer((q, r) => { let body = ""; q.on("data", (d) => { body += d; }); q.on("end", () => { got.push({ headers: q.headers, body }); r.end("ok"); }); });
    await new Promise<void>((ok) => store.listen(0, "127.0.0.1", ok)); url = `http://127.0.0.1:${(store.address() as AddressInfo).port}/hook`;
  });
  afterAll(() => { store.close(); });
  // The database clock is finer than ours, so a call queued this very millisecond may be due only in the next one.
  const send = async () => { got.length = 0; expect((await api("POST", "/merchant/webhooks/test", { cookie })).status).toBe(200); for (let i = 0; i < 50 && !got.length; i++) { await deliverWebhooks(); if (!got.length) await new Promise((ok) => setTimeout(ok, 10)); } expect(got).toHaveLength(1); return got[0]!; };
  const signedWith = (secret: string, { headers, body }: { headers: IncomingHttpHeaders; body: string }) => { const p = Object.fromEntries(String(headers["x-daffa-signature"]).split(",").map((x) => x.split("="))) as { t: string; v1: string }; return p.v1 === createHmac("sha256", secret).update(`${p.t}.${body}`).digest("hex"); };
  it("signs every call with the secret shown once, and stores that secret encrypted", async () => {
    const { status, data } = await api<{ id: string; secret: string }>("POST", "/merchant/webhooks", { cookie, body: { url, events: ["order.updated"] } }); expect(status).toBe(201); expect(data.secret).toMatch(/^whsec_/);
    const call = await send(); expect(signedWith(data.secret, call)).toBe(true); expect(signedWith("whsec_other", call)).toBe(false); expect(JSON.stringify((await api("GET", "/merchant/webhooks", { cookie })).data)).not.toContain(data.secret);
    const db = await getDb(), raw = async () => JSON.stringify(await db.execute(sql`select secret from webhooks where id = ${data.id}`)); expect(await raw()).toContain("enc:v1:"); expect(await raw()).not.toContain(data.secret);
    // One saved before encryption keeps working, and the next setup encrypts it.
    await db.execute(sql`update webhooks set secret = ${data.secret} where id = ${data.id}`); expect(signedWith(data.secret, await send())).toBe(true); await migrateDb(); expect(await raw()).not.toContain(data.secret); expect(signedWith(data.secret, await send())).toBe(true);
  });
});
