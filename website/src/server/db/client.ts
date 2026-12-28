import "server-only";
import { mkdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;
type Handle = { db: DB; kind: "postgres" | "pglite"; close: () => Promise<void>; pool?: import("pg").Pool };
/** One instance per process. globalThis survives dev hot reloads. */
const g = globalThis as unknown as { __daffaDb?: Promise<Handle>; __daffaMigrated?: { journal: string; done: Promise<void> } };

async function open(): Promise<Handle> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { Pool } = await import("pg");
    const { drizzle } = await import("drizzle-orm/node-postgres");
    const pool = new Pool({ connectionString: url, max: Number(process.env.DATABASE_POOL_MAX ?? 10) });
    return { db: drizzle(pool, { schema }) as unknown as DB, kind: "postgres", pool, close: () => pool.end() };
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const dir = process.env.PGLITE_DIR ?? path.join(process.cwd(), ".data", "pg");
  if (dir !== "memory://") mkdirSync(dir, { recursive: true });
  const client = new PGlite(dir, { relaxedDurability: process.env.PGLITE_RELAXED === "1" });
  await client.waitReady;
  return { db: drizzle(client, { schema }) as unknown as DB, kind: "pglite", close: () => client.close() };
}
export function dbHandle(): Promise<Handle> {
  if (process.env.NEXT_PHASE === "phase-production-build") throw new Error("The database must not be queried during next build");
  return (g.__daffaDb ??= open().catch((e) => { g.__daffaDb = undefined; throw e; }));
}
export const getDb = async () => { const h = await dbHandle(); if (h.kind === "pglite" && process.env.NODE_ENV === "development") await catchUp(); return h.db; };
export async function closeDb() { if (g.__daffaDb) { await (await g.__daffaDb).close(); g.__daffaDb = undefined; } }

/** In development the embedded database belongs to the running server alone, so it applies new migrations itself, once each. */
const journal = path.join(process.cwd(), "drizzle", "meta", "_journal.json"); let latest: string | undefined;
function catchUp() {
  latest ??= readFileSync(journal, "utf8"); if (g.__daffaMigrated?.journal !== latest) g.__daffaMigrated = { journal: latest, done: migrateDb().catch((e) => { g.__daffaMigrated = undefined; throw e; }) };
  return g.__daffaMigrated.done;
}
/** Payout destinations and webhook secrets saved before their columns were encrypted are encrypted in place. Safe to run again. */
async function sealOld(db: DB) {
  const w = schema.webhooks; for (const r of await db.select({ id: w.id, secret: w.secret }).from(w).where(sql`${w.secret} not like 'enc:v1:%'`)) await db.update(w).set({ secret: r.secret }).where(eq(w.id, r.id));
  for (const t of [schema.merchants, schema.drivers]) for (const r of await db.select({ id: t.id, method: t.payoutMethod }).from(t).where(sql`jsonb_typeof(${t.payoutMethod}) = 'object'`)) await db.update(t).set({ payoutMethod: r.method }).where(eq(t.id, r.id));
}
export async function migrateDb() {
  const h = await dbHandle();
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (h.kind === "postgres") await (await import("drizzle-orm/node-postgres/migrator")).migrate(h.db as never, { migrationsFolder });
  else await (await import("drizzle-orm/pglite/migrator")).migrate(h.db as never, { migrationsFolder });
  await sealOld(h.db);
}
