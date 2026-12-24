import "server-only";
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import { brand } from "@/config/brand";

const ABC = "23456789ABCDEFGHJKMNPQRSTVWXYZ"; // no 0/O, 1/I/L, U
export function randomCode(n: number) { let s = ""; for (let i = 0; i < n; i++) s += ABC[randomInt(ABC.length)]; return s; }
export const uid = (prefix: string) => `${prefix}_${randomBytes(12).toString("base64url")}`;
/** 30^10 possibilities: codes cannot be guessed or walked. */
export const trackingCode = () => `${brand.trackingPrefix}${randomCode(10)}`;
export const pin4 = () => String(randomInt(0, 10_000)).padStart(4, "0");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
export const hmac = (key: string, data: string, alg: "sha256" | "sha512" = "sha256") => createHmac(alg, key).update(data).digest("hex");
export function safeEqual(a: string, b: string) { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && timingSafeEqual(x, y); }
/** The local-driver escape hatch only works on localhost, so it can never weaken a real deployment. */
export const isProd = () => process.env.NODE_ENV === "production" && !(process.env.DAFFA_ALLOW_LOCAL_DRIVERS === "true" && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(brand.url));
export function appSecret(): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (s) return s;
  if (isProd()) throw new Error("BETTER_AUTH_SECRET is required in production");
  return "local-development-secret-not-for-production-use";
}
export class AppError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fields?: Record<string, string>) { super(message); }
}
export const notFound = (what = "Resource") => new AppError(404, "not_found", `${what} not found`);
export const forbidden = (m = "You do not have access to this") => new AppError(403, "forbidden", m);
export const conflict = (code: string, m: string) => new AppError(409, code, m);
/** 09:00 tomorrow on the wall clock of a time zone, whatever its offset is on that day. */
export function nextMorning(timeZone: string, now = new Date(), hour = 9): Date {
  const wall = (d: Date) => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(d).map((x) => [x.type, Number(x.value)])); return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!); };
  const t = new Date(wall(now)), target = Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1, hour); let at = target;
  for (let i = 0; i < 2; i++) at = target - (wall(new Date(at)) - at);
  return new Date(at);
}
export const invalid = (m: string, fields?: Record<string, string>) => new AppError(422, "invalid", m, fields);
