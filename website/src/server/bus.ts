import "server-only";
import { EventEmitter } from "node:events";
import { dbHandle } from "./db/client";

export type LiveEvent =
  | { type: "order"; orderId: string; code: string; status: string; merchantId: string; driverId: string | null }
  | { type: "driver"; driverId: string; lat: number; lng: number; online: boolean; heading?: number | null; merchantIds?: string[]; codes?: string[] }
  | { type: "offer"; driverId: string; offerId: string; status: string; orderId: string }
  | { type: "notification"; userId: string }
  | { type: "ticket"; ticketId: string; userId: string };
const g = globalThis as unknown as { __daffaBus?: EventEmitter; __daffaListen?: Promise<void> };
const bus = (g.__daffaBus ??= new EventEmitter().setMaxListeners(0));
const CHANNEL = "daffa_live";

/** In-process locally; LISTEN/NOTIFY on Postgres so several instances share events. */
async function ensureListener() {
  const h = await dbHandle();
  if (h.kind !== "postgres" || !h.pool) return;
  await (g.__daffaListen ??= (async () => {
    const { Client } = await import("pg");
    const client = new Client({ connectionString: process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL });
    client.on("notification", (m) => { if (m.payload) bus.emit("event", JSON.parse(m.payload) as LiveEvent); });
    client.on("error", () => { g.__daffaListen = undefined; });
    await client.connect();
    await client.query(`LISTEN ${CHANNEL}`);
  })().catch((e) => { g.__daffaListen = undefined; throw e; }));
}
export async function publish(e: LiveEvent) {
  const h = await dbHandle();
  if (h.kind === "postgres" && h.pool) await h.pool.query("select pg_notify($1, $2)", [CHANNEL, JSON.stringify(e)]);
  else bus.emit("event", e);
}
export async function subscribe(fn: (e: LiveEvent) => void): Promise<() => void> {
  await ensureListener();
  bus.on("event", fn);
  return () => bus.off("event", fn);
}
