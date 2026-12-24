import "server-only";
import { randomInt } from "node:crypto";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { phoneNumber } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { APIError } from "better-auth/api";
import { expo } from "@better-auth/expo";
import { eq, sql } from "drizzle-orm";
import { brand } from "@/config/brand";
import { normalizePhone } from "@/contract";
import { getDb, type DB } from "./db/client";
import * as s from "./db/schema";
import { appSecret, hmac, isProd, safeEqual, uid } from "./util";
import { email, sms } from "./adapters";

export const OTP = { length: 6, ttlS: 300, maxAttempts: 5, maxPerWindow: 4, windowS: 900 } as const;
const otpHash = (phone: string, code: string) => hmac(appSecret(), `otp:${phone}:${code}`);

/** Store only an HMAC of the code; at most 4 sends per phone per 15 minutes. */
export async function issueOtp(phone: string, code: string) {
  const db = await getDb();
  const now = Date.now(), windowFloor = new Date(now - OTP.windowS * 1000);
  const [row] = await db.insert(s.otpCodes).values({ phone, codeHash: otpHash(phone, code), expiresAt: new Date(now + OTP.ttlS * 1000) })
    .onConflictDoUpdate({ target: s.otpCodes.phone, set: {
      codeHash: sql`excluded.code_hash`, attempts: 0, expiresAt: sql`excluded.expires_at`,
      sentInWindow: sql`case when ${s.otpCodes.windowStart} < ${windowFloor.toISOString()}::timestamptz then 1 else ${s.otpCodes.sentInWindow} + 1 end`,
      windowStart: sql`case when ${s.otpCodes.windowStart} < ${windowFloor.toISOString()}::timestamptz then now() else ${s.otpCodes.windowStart} end`,
    }, setWhere: sql`${s.otpCodes.windowStart} < ${windowFloor.toISOString()}::timestamptz or ${s.otpCodes.sentInWindow} < ${OTP.maxPerWindow}` }).returning();
  if (!row) throw new APIError("TOO_MANY_REQUESTS", { message: "Too many codes requested. Try again in 15 minutes." });
}
/** Single use, attempt-limited, constant-time. */
export async function checkOtp(phone: string, code: string): Promise<boolean> {
  const db = await getDb();
  const [row] = await db.update(s.otpCodes).set({ attempts: sql`${s.otpCodes.attempts} + 1` }).where(eq(s.otpCodes.phone, phone)).returning();
  if (!row || row.expiresAt.getTime() < Date.now() || row.attempts > OTP.maxAttempts) return false;
  if (!safeEqual(row.codeHash, otpHash(phone, code))) return false;
  await db.update(s.otpCodes).set({ expiresAt: new Date(0) }).where(eq(s.otpCodes.phone, phone));
  return true;
}

function build(db: DB) {
  const dev = !isProd();
  return betterAuth({
    appName: brand.name.en,
    baseURL: process.env.BETTER_AUTH_URL ?? brand.url,
    basePath: "/api/auth",
    secret: appSecret(),
    database: drizzleAdapter(db as never, { provider: "pg", schema: { user: s.users, session: s.sessions, account: s.accounts, verification: s.verifications, rateLimit: s.rateLimits } }),
    trustedOrigins: [brand.url, `${brand.scheme}://`, ...(process.env.TRUSTED_ORIGINS?.split(",") ?? []), ...(dev ? ["exp://", "exp://**", "http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:8081"] : [])],
    emailAndPassword: {
      enabled: true, minPasswordLength: 8, revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => { await email.send({ to: user.email, subject: `${brand.name.ar} | ${brand.name.en}: كلمة المرور / Password`, html: `<p dir="rtl">لاختيار كلمة مرور جديدة افتح هذا الرابط خلال ساعة:</p><p><a href="${url}">${url}</a></p><p>Open this link within one hour to choose a new password.</p>` }); },
    },
    user: {
      additionalFields: { role: { type: "string", required: false, defaultValue: "merchant_owner", input: false }, locale: { type: "string", required: false, defaultValue: "ar" }, disabled: { type: "boolean", required: false, defaultValue: false, input: false } },
    },
    session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
    rateLimit: { enabled: process.env.NODE_ENV !== "test", window: 60, max: 120, storage: "database", customRules: { "/sign-in/email": { window: 60, max: 8 }, "/sign-up/email": { window: 300, max: 8 }, "/phone-number/send-otp": { window: 300, max: 6 }, "/phone-number/verify": { window: 300, max: 15 } } },
    advanced: { cookiePrefix: brand.scheme, database: { generateId: () => uid("usr") } },
    databaseHooks: {
      // Better Auth keeps its own plaintext copy of phone codes. We verify against our hash, so blank theirs.
      verification: { create: { before: async (v) => (/^\d{4,8}:\d+$/.test(v.value) ? { data: { ...v, value: "redacted:0" } } : undefined) }, update: { before: async (v) => (typeof v.value === "string" && /^\d{4,8}:\d+$/.test(v.value) ? { data: { ...v, value: "redacted:0" } } : undefined) } },
      session: { create: { before: async (sess) => { const [u] = await db.select({ d: s.users.disabled }).from(s.users).where(eq(s.users.id, sess.userId)); if (u?.d) throw new APIError("FORBIDDEN", { message: "This account is disabled" }); } } },
    },
    plugins: [
      phoneNumber({
        otpLength: OTP.length, expiresIn: OTP.ttlS,
        phoneNumberValidator: (p) => normalizePhone(p) === p,
        // The code Better Auth passes in is ignored on purpose: ours is generated here and only its HMAC is stored.
        sendOTP: async ({ phoneNumber: phone }) => { const code = String(randomInt(0, 10 ** OTP.length)).padStart(OTP.length, "0"); await issueOtp(phone, code); await sms.send(phone, `${code} رمز ${brand.name.ar}. لا تشاركه مع أحد.\n${code} is your ${brand.name.en} code. Never share it.`); },
        verifyOTP: ({ phoneNumber: phone, code }) => checkOtp(phone, code),
        signUpOnVerification: { getTempEmail: (p) => `${p.slice(1)}@phone.${brand.domain}`, getTempName: () => brand.name.ar },
      }),
      expo(),
      nextCookies(),
    ],
  });
}
export type Auth = ReturnType<typeof build>;
const g = globalThis as unknown as { __daffaAuth?: Auth };
export async function getAuth(): Promise<Auth> { return (g.__daffaAuth ??= build(await getDb())); }
export async function sessionFrom(headers: Headers) { return (await getAuth()).api.getSession({ headers }); }
