import "server-only";
import { randomUUID } from "node:crypto";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { brand } from "@/config/brand";
import { ROLES, type ApiError, type Role } from "@/contract";
import { IllegalTransitionError } from "@/contract/status";
import { sessionFrom } from "../auth";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { AppError, forbidden, isProd, sha256 } from "../util";
import { hit, idempotent, type Actor } from "../services/core";

type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
type Access = "public" | "user" | "merchant" | "driver" | "ops" | readonly Role[];
export type Ctx<B, Q> = { req: Request; url: URL; params: Record<string, string>; body: B; query: Q; actor: Actor; ip: string };
type Def<B extends z.ZodType, Q extends z.ZodType> = {
  method: Method; path: string; tag: string; summary: string; access: Access; body?: B; query?: Q; status?: number;
  /** Merchant API keys may call this. */ apiKey?: boolean; /** Honour Idempotency-Key. */ idempotent?: boolean; /** Per IP (public) or per user. */ rate?: [max: number, windowS: number]; raw?: boolean;
};
export type Route = Def<z.ZodType, z.ZodType> & { re: RegExp; keys: string[]; run: (c: Ctx<never, never>) => Promise<unknown> };
export const routes: Route[] = [];
export function route<B extends z.ZodType = z.ZodUndefined, Q extends z.ZodType = z.ZodUndefined>(d: Def<B, Q>, run: (c: Ctx<z.output<B>, z.output<Q>>) => Promise<unknown>) {
  const keys: string[] = [];
  const re = new RegExp(`^${d.path.replace(/:(\w+)(\*?)/g, (_, k: string, star: string) => { keys.push(k); return star ? "(.+)" : "([^/]+)"; })}$`);
  routes.push({ ...d, re, keys, run: run as Route["run"] } as Route);
}

export const ipOf = (h: Headers) => h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
const ANON: Actor = { userId: null, role: "api", merchantId: null, driverId: null };
export async function actorFrom(headers: Headers): Promise<Actor | null> {
  const db = await getDb(), ip = ipOf(headers);
  const bearer = /^Bearer (dfk_[\w-]+)$/.exec(headers.get("authorization") ?? "")?.[1];
  if (bearer) {
    const [k] = await db.select({ k: s.apiKeys, active: s.merchants.active }).from(s.apiKeys).innerJoin(s.merchants, eq(s.merchants.id, s.apiKeys.merchantId)).where(and(eq(s.apiKeys.hash, sha256(bearer)), isNull(s.apiKeys.revokedAt)));
    if (!k?.active) return null;
    await db.update(s.apiKeys).set({ lastUsedAt: new Date() }).where(eq(s.apiKeys.id, k.k.id));
    return { userId: null, role: "api", merchantId: k.k.merchantId, driverId: null, ip };
  }
  const sess = await sessionFrom(headers);
  if (!sess) return null;
  // Role and links come from the database on every request, never from the cookie.
  const [u] = await db.select({ id: s.users.id, name: s.users.name, role: s.users.role, disabled: s.users.disabled, m: s.merchantMembers.merchantId, d: s.drivers.id }).from(s.users).leftJoin(s.merchantMembers, eq(s.merchantMembers.userId, s.users.id)).leftJoin(s.drivers, eq(s.drivers.userId, s.users.id)).where(eq(s.users.id, sess.user.id));
  if (!u || u.disabled) return null;
  return { userId: u.id, name: u.name, role: u.role, merchantId: u.role.startsWith("merchant") ? u.m : null, driverId: u.role === "driver" ? u.d : null, ip };
}
function check(access: Access, a: Actor | null, apiKey?: boolean) {
  if (access === "public") return;
  if (!a) throw new AppError(401, "unauthenticated", "Sign in first");
  if (a.role === "api") { if (apiKey) return; throw forbidden("API keys cannot call this endpoint"); }
  const ops = ["dispatcher", "finance", "admin"].includes(a.role);
  const ok = access === "user" || (access === "ops" && ops) || (access === "merchant" && !!a.merchantId) || (access === "driver" && !!a.driverId) || (Array.isArray(access) && access.includes(a.role as Role));
  if (!ok) throw forbidden();
}
const trusted = () => new Set([new URL(brand.url).origin, ...(process.env.TRUSTED_ORIGINS?.split(",") ?? [])]);
/** Cookie-authenticated writes must come from our own pages. Native apps send no Origin. */
function checkOrigin(req: Request, url: URL) {
  const o = req.headers.get("origin");
  if (!o || req.headers.get("authorization") || trusted().has(o) || o === url.origin) return;
  if (o.startsWith(`${brand.scheme}://`) || (!isProd() && /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+)(:\d+)?$/.test(o)) || o === `https://${req.headers.get("host")}` || o === `http://${req.headers.get("host")}`) return;
  throw new AppError(403, "bad_origin", "This request came from another site");
}
const fieldsOf = (e: z.ZodError) => Object.fromEntries(e.issues.map((i) => [i.path.join(".") || "body", i.message]));
const json = (data: unknown, status: number, h: Record<string, string>) => new Response(status === 204 ? null : JSON.stringify(data ?? null), { status, headers: { ...(status === 204 ? {} : { "content-type": "application/json; charset=utf-8" }), "cache-control": "no-store", ...h } });

export async function handle(req: Request): Promise<Response> {
  const requestId = randomUUID(), url = new URL(req.url), h = { "x-request-id": requestId };
  const fail = (status: number, code: string, message: string, fields?: Record<string, string>) => json({ error: { code, message, ...(fields ? { fields } : {}), requestId } } satisfies ApiError, status, h);
  try {
    const path = url.pathname.replace(/^\/api\/v1/, "").replace(/\/$/, "") || "/";
    const hits = routes.filter((r) => r.re.test(path));
    if (!hits.length) return fail(404, "no_route", `No endpoint at ${path}`);
    const r = hits.find((x) => x.method === req.method);
    if (!r) return fail(405, "bad_method", `Use ${hits.map((x) => x.method).join(" or ")}`);
    const m = r.re.exec(path)!, params = Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1]!)]));
    const actor = r.access === "public" ? null : await actorFrom(req.headers);
    check(r.access, actor, r.apiKey);
    if (req.method !== "GET" && r.access !== "public") checkOrigin(req, url);
    const ip = ipOf(req.headers), who = actor?.userId ?? actor?.merchantId ?? ip;
    if (r.rate && !(await hit(`${r.method}:${r.path}:${who}`, r.rate[0], r.rate[1]))) return fail(429, "rate_limited", "Too many requests. Wait a moment and try again.");
    let query: unknown, body: unknown;
    if (r.query) { const p = r.query.safeParse(Object.fromEntries(url.searchParams)); if (!p.success) return fail(422, "invalid", "Some filters are not valid", fieldsOf(p.error)); query = p.data; }
    if (r.body) {
      if (Number(req.headers.get("content-length") ?? 0) > 3_000_000) return fail(413, "too_large", "The request is too large");
      let raw: unknown; try { raw = JSON.parse(await req.text()); } catch { return fail(400, "bad_json", "The request body is not valid JSON"); }
      const p = r.body.safeParse(raw); if (!p.success) return fail(422, "invalid", "Some fields need attention", fieldsOf(p.error)); body = p.data;
    }
    const ctx = { req, url, params, body, query, actor: actor ?? { ...ANON, ip }, ip } as Ctx<never, never>;
    const status = r.status ?? 200;
    if (r.idempotent) {
      const out = await idempotent(`${who}:${r.method}:${path}`.slice(0, 300), req.headers.get("idempotency-key"), body, async () => ({ status, data: await r.run(ctx) }));
      return json(out.data, out.status, { ...h, ...(out.replayed ? { "idempotency-replayed": "true" } : {}) });
    }
    const data = await r.run(ctx);
    return data instanceof Response ? data : json(data, status, h);
  } catch (e) {
    if (e instanceof AppError) return fail(e.status, e.code, e.message, e.fields);
    if (e instanceof IllegalTransitionError) return fail(409, e.code, e.message);
    if (e instanceof z.ZodError) return fail(422, "invalid", "Some fields need attention", fieldsOf(e));
    const pg = (e as { code?: string; cause?: { code?: string } }); const code = pg.code ?? pg.cause?.code;
    if (code === "23505") return fail(409, "duplicate", "This already exists");
    console.error(`[api ${requestId}]`, e);
    return fail(500, "internal", "Something went wrong on our side. Quote the request ID to support.");
  }
}

export function openapi() {
  const paths: Record<string, Record<string, unknown>> = {};
  const schema = (t: z.ZodType) => { const j = z.toJSONSchema(t, { io: "input", unrepresentable: "any" }) as Record<string, unknown>; delete j.$schema; return j; };
  for (const r of routes) {
    const q = r.query ? (schema(r.query) as { properties?: Record<string, unknown>; required?: string[] }) : null;
    (paths[`/api/v1${r.path.replace(/:(\w+)\*?/g, "{$1}")}`] ??= {})[r.method.toLowerCase()] = {
      tags: [r.tag], summary: r.summary, operationId: `${r.method.toLowerCase()}${r.path.replace(/[^\w]+(\w)/g, (_, c: string) => c.toUpperCase())}`,
      security: r.access === "public" ? [] : [{ session: [] }, ...(r.apiKey ? [{ apiKey: [] }] : [])], "x-access": r.access,
      parameters: [...r.keys.map((k) => ({ name: k, in: "path", required: true, schema: { type: "string" } })), ...Object.entries(q?.properties ?? {}).map(([name, sc]) => ({ name, in: "query", required: false, schema: sc })), ...(r.idempotent ? [{ name: "Idempotency-Key", in: "header", required: false, schema: { type: "string", maxLength: 200 } }] : [])],
      ...(r.body ? { requestBody: { required: true, content: { "application/json": { schema: schema(r.body) } } } } : {}),
      responses: { [String(r.status ?? 200)]: { description: "OK" }, "4XX": { description: "Error", content: { "application/json": { schema: { $ref: "#/components/schemas/Error" } } } } },
    };
  }
  return { openapi: "3.1.0", info: { title: `${brand.name.en} API`, version: "1.0.0", description: "Money is integer minor units: 2 decimals for EGP, SAR, AED, QAR; 3 for OMR, BHD, KWD. Lists are cursor-paginated. Send Idempotency-Key on writes. Webhooks are signed: x-daffa-signature: t=<unix>,v1=<HMAC-SHA256 of `t.body`>." }, servers: [{ url: brand.url }], paths,
    components: { securitySchemes: { session: { type: "apiKey", in: "cookie", name: `${brand.scheme}.session_token` }, apiKey: { type: "http", scheme: "bearer", description: "Merchant API key, starts with dfk_" } }, schemas: { Error: { type: "object", required: ["error"], properties: { error: { type: "object", required: ["code", "message", "requestId"], properties: { code: { type: "string" }, message: { type: "string" }, fields: { type: "object", additionalProperties: { type: "string" } }, requestId: { type: "string" } } } } } } } };
}
export { ROLES };
