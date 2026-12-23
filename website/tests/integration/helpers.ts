import { handle } from "@/server/api";
import { getAuth } from "@/server/auth";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { getDb, migrateDb } from "@/server/db/client";
import * as schema from "@/server/db/schema";
import { seedDemo, seedReference } from "@/server/seed";
import { DEMO } from "@/server/seed/data";
export const BASE = "http://localhost:3000";
/** A migrated, seeded database is built once per schema/seed/service version, then loaded from a snapshot by every test file. */
function fingerprint() { const h = createHash("sha256"), walk = (d: string) => { for (const e of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else h.update(e.name).update(readFileSync(p)); } }; ["drizzle", "src/server/db", "src/server/seed", "src/server/services", "src/engines", "src/contract"].forEach(walk); return h.digest("hex").slice(0, 16); }
export async function boot() {
  const file = path.join(process.cwd(), ".data", `test-${fingerprint()}.tar`), g = globalThis as unknown as { __daffaDb?: Promise<unknown> };
  if (existsSync(file)) { const client = new PGlite({ loadDataDir: new Blob([readFileSync(file)]) }); await client.waitReady; g.__daffaDb = Promise.resolve({ db: drizzle(client, { schema }), kind: "pglite", close: () => client.close() }); await (await getDb()).update(schema.drivers).set({ lastSeenAt: new Date() }); return; }
  const client = new PGlite(); await client.waitReady; g.__daffaDb = Promise.resolve({ db: drizzle(client, { schema }), kind: "pglite", close: () => client.close() });
  await migrateDb(); await seedReference(); await seedDemo(undefined, "small");
  mkdirSync(path.dirname(file), { recursive: true }); for (const old of readdirSync(path.dirname(file))) if (/^test-.*\.tar$/.test(old)) rmSync(path.join(path.dirname(file), old), { force: true });
  const tmp = `${file}.${process.pid}`; writeFileSync(tmp, Buffer.from(await (await client.dumpDataDir("none")).arrayBuffer())); renameSync(tmp, file);
}
export type Res<T = Record<string, unknown>> = { status: number; data: T; headers: Headers };
export async function api<T = Record<string, never>>(method: string, path: string, o: { cookie?: string; body?: unknown; headers?: Record<string, string> } = {}): Promise<Res<T>> {
  const r = await handle(new Request(`${BASE}/api/v1${path}`, { method, headers: { ...(o.cookie ? { cookie: o.cookie } : {}), ...(o.body !== undefined ? { "content-type": "application/json" } : {}), ...o.headers }, body: o.body === undefined ? undefined : JSON.stringify(o.body) }));
  const t = await r.text(); return { status: r.status, headers: r.headers, data: (t ? JSON.parse(t) : null) as T };
}
export async function signIn(email: string, password: string = DEMO.password) {
  const r = await (await getAuth()).handler(new Request(`${BASE}/api/auth/sign-in/email`, { method: "POST", headers: { "content-type": "application/json", origin: BASE }, body: JSON.stringify({ email, password }) }));
  if (!r.ok) throw new Error(`sign in ${email}: ${r.status} ${await r.text()}`);
  return r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");
}
export { DEMO };
