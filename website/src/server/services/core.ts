import "server-only";
import { and, eq, inArray, lt, or, sql } from "drizzle-orm";
import { brand } from "@/config/brand";
import type { OrderStatus, Role } from "@/contract";
import { getDb, type DB } from "../db/client";
import * as s from "../db/schema";
import { conflict, forbidden, hmac, invalid, isProd, sha256, uid } from "../util";
import { publish } from "../bus";
import { push } from "../adapters";

export type Tx = Parameters<Parameters<DB["transaction"]>[0]>[0];
export type Conn = DB | Tx;
export type Actor = { userId: string | null; role: Role | "system" | "api"; name?: string; merchantId: string | null; driverId: string | null; ip?: string };
export const SYSTEM: Actor = { userId: null, role: "system", merchantId: null, driverId: null };
export const OPS_ROLES: Role[] = ["dispatcher", "finance", "admin"];
export const isOps = (a: Actor) => a.role === "system" || OPS_ROLES.includes(a.role as Role);
export const requireMerchant = (a: Actor) => { if (!a.merchantId) throw forbidden("This needs a merchant account"); return a.merchantId; };
export const requireDriver = (a: Actor) => { if (!a.driverId) throw forbidden("This needs a driver account"); return a.driverId; };

export async function audit(db: Conn, a: Actor, action: string, entity: string, entityId: string | null, before?: unknown, after?: unknown) {
  await db.insert(s.auditLogs).values({ id: uid("aud"), actorId: a.userId, actorRole: a.role, action, entity, entityId, before: before ?? null, after: after ?? null, ip: a.ip ?? null });
}

/** Same key + same body returns the first answer. Same key + different body is refused. */
export async function idempotent<T>(scope: string, key: string | null, body: unknown, run: () => Promise<{ status: number; data: T }>): Promise<{ status: number; data: T; replayed: boolean }> {
  if (!key) return { ...(await run()), replayed: false };
  if (key.length > 200) throw invalid("Idempotency-Key is too long");
  const db = await getDb();
  const requestHash = sha256(JSON.stringify(body ?? null));
  const where = and(eq(s.idempotencyKeys.scope, scope), eq(s.idempotencyKeys.key, key));
  await db.delete(s.idempotencyKeys).where(and(where, sql`${s.idempotencyKeys.status} is null`, lt(s.idempotencyKeys.createdAt, new Date(Date.now() - 60_000))));
  const [mine] = await db.insert(s.idempotencyKeys).values({ key, scope, requestHash }).onConflictDoNothing().returning();
  if (!mine) {
    const [old] = await db.select().from(s.idempotencyKeys).where(where);
    if (old && old.requestHash !== requestHash) throw invalid("This Idempotency-Key was already used with a different request");
    if (!old || old.status === null) throw conflict("in_progress", "The same request is still being processed");
    return { status: old.status, data: old.response as T, replayed: true };
  }
  try {
    const r = await run();
    await db.update(s.idempotencyKeys).set({ status: r.status, response: r.data as object }).where(where);
    return { ...r, replayed: false };
  } catch (e) { await db.delete(s.idempotencyKeys).where(where); throw e; }
}

/** Fixed window, atomic in the database, so it holds across instances. */
export async function hit(key: string, max: number, windowS: number): Promise<boolean> {
  const db = await getDb();
  const now = Date.now(), floor = now - windowS * 1000;
  const [r] = await db.insert(s.rateLimits).values({ id: uid("rl"), key: `v1:${key}`, count: 1, lastRequest: now }).onConflictDoUpdate({
    target: s.rateLimits.key,
    set: { count: sql`case when ${s.rateLimits.lastRequest} < ${floor} then 1 else ${s.rateLimits.count} + 1 end`, lastRequest: sql`case when ${s.rateLimits.lastRequest} < ${floor} then ${now} else ${s.rateLimits.lastRequest} end` },
  }).returning();
  return (r?.count ?? 1) <= max;
}

export type Note = { kind: string; ar: [string, string]; en: [string, string]; orderId?: string };
export async function notifyUsers(userIds: string[], n: Note) {
  const ids = [...new Set(userIds)]; if (!ids.length) return;
  const db = await getDb();
  await db.insert(s.notifications).values(ids.map((userId) => ({ id: uid("ntf"), userId, kind: n.kind, titleAr: n.ar[0], bodyAr: n.ar[1], titleEn: n.en[0], bodyEn: n.en[1], orderId: n.orderId ?? null })));
  for (const userId of ids) await publish({ type: "notification", userId });
  const rows = await db.select({ token: s.pushTokens.token, locale: s.users.locale }).from(s.pushTokens).innerJoin(s.users, eq(s.users.id, s.pushTokens.userId)).where(inArray(s.pushTokens.userId, ids));
  for (const l of ["ar", "en"] as const) {
    const tokens = rows.filter((r) => (r.locale === "en" ? "en" : "ar") === l).map((r) => r.token);
    await push.send(tokens, { title: n[l][0], body: n[l][1], data: n.orderId ? { orderId: n.orderId } : undefined }).catch((e) => console.error("push failed", e));
  }
}
export async function merchantUserIds(merchantId: string) { const db = await getDb(); return (await db.select({ id: s.merchantMembers.userId }).from(s.merchantMembers).where(eq(s.merchantMembers.merchantId, merchantId))).map((r) => r.id); }
export async function opsUserIds() { const db = await getDb(); return (await db.select({ id: s.users.id }).from(s.users).where(and(inArray(s.users.role, ["dispatcher", "admin"]), eq(s.users.disabled, false)))).map((r) => r.id); }

/* ---------- webhooks: HMAC-signed, retried with backoff ---------- */
const BACKOFF_S = [0, 30, 120, 600, 3600, 21_600];
export async function queueWebhook(merchantId: string, event: string, data: unknown) {
  const db = await getDb();
  const hooks = (await db.select().from(s.webhooks).where(and(eq(s.webhooks.merchantId, merchantId), eq(s.webhooks.active, true)))).filter((h) => h.events.includes(event));
  if (hooks.length) await db.insert(s.webhookDeliveries).values(hooks.map((h) => ({ id: uid("whd"), webhookId: h.id, event, payload: { event, createdAt: new Date().toISOString(), data } as object })));
}
export const signWebhook = (secret: string, timestamp: number, body: string) => `t=${timestamp},v1=${hmac(secret, `${timestamp}.${body}`)}`;
/** Stop merchants pointing webhooks at our own network. */
export function isPrivateHost(host: string) {
  const h = host.replace(/^\[|\]$/g, "").toLowerCase();
  return h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.)/.test(h) || h === "::1" || h === "::" || /^(fc|fd|fe80|::ffff:)/.test(h);
}
export async function deliverWebhooks(limit = 10) {
  const db = await getDb();
  const due = await db.select({ d: s.webhookDeliveries, h: s.webhooks }).from(s.webhookDeliveries).innerJoin(s.webhooks, eq(s.webhooks.id, s.webhookDeliveries.webhookId)).where(and(eq(s.webhookDeliveries.status, "pending"), or(lt(s.webhookDeliveries.nextAttemptAt, new Date())))).limit(limit);
  await Promise.all(due.map(async ({ d, h }) => {
    const attempt = d.attempt + 1;
    const [claimed] = await db.update(s.webhookDeliveries).set({ attempt, nextAttemptAt: new Date(Date.now() + 60_000) }).where(and(eq(s.webhookDeliveries.id, d.id), eq(s.webhookDeliveries.attempt, d.attempt))).returning();
    if (!claimed) return;
    const body = JSON.stringify(d.payload), t = Math.floor(Date.now() / 1000);
    let code: number | null = null;
    try {
      const url = new URL(h.url);
      if (isProd()) {
        const { lookup } = await import("node:dns/promises");
        const ips = await lookup(url.hostname, { all: true });
        if (isPrivateHost(url.hostname) || ips.some((i) => isPrivateHost(i.address))) throw new Error("private host");
      }
      const r = await fetch(url, { method: "POST", body, redirect: "manual", signal: AbortSignal.timeout(8000), headers: { "content-type": "application/json", "user-agent": `${brand.name.en}-Webhooks/1`, "x-daffa-event": d.event, "x-daffa-delivery": d.id, "x-daffa-signature": signWebhook(h.secret, t, body) } });
      code = r.status;
    } catch { code = null; }
    const ok = code !== null && code >= 200 && code < 300, last = attempt >= BACKOFF_S.length;
    await db.update(s.webhookDeliveries).set({ status: ok ? "delivered" : last ? "failed" : "pending", responseCode: code, nextAttemptAt: ok || last ? null : new Date(Date.now() + BACKOFF_S[attempt]! * 1000) }).where(eq(s.webhookDeliveries.id, d.id));
  }));
  return due.length;
}
export type OrderRow = typeof s.orders.$inferSelect;
export const publishOrder = (o: { id: string; code: string; status: OrderStatus; merchantId: string; driverId: string | null }) => publish({ type: "order", orderId: o.id, code: o.code, status: o.status, merchantId: o.merchantId, driverId: o.driverId });
