import "server-only";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

export type DB = PgDatabase<PgQueryResultHKT, typeof schema>;
type Handle = { db: DB; kind: "postgres" | "pglite"; close: () => Promise<void>; pool?: import("pg").Pool };
/** One instance per process. globalThis survives dev hot reloads. */
const g = globalThis as unknown as { __daffaDb?: Promise<Handle> };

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
export const getDb = async () => (await dbHandle()).db;
export async function closeDb() { if (g.__daffaDb) { await (await g.__daffaDb).close(); g.__daffaDb = undefined; } }

export async function migrateDb() {
  const h = await dbHandle();
  const migrationsFolder = path.join(process.cwd(), "drizzle");
  if (h.kind === "postgres") await (await import("drizzle-orm/node-postgres/migrator")).migrate(h.db as never, { migrationsFolder });
  else await (await import("drizzle-orm/pglite/migrator")).migrate(h.db as never, { migrationsFolder });
}
