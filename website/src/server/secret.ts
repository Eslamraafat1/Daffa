import { brand } from "@/config/brand";
/** The local-driver escape hatch only works on localhost, so it can never weaken a real deployment. */
export const isProd = () => process.env.NODE_ENV === "production" && !(process.env.DAFFA_ALLOW_LOCAL_DRIVERS === "true" && /^https?:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/.test(brand.url));
export function appSecret(): string {
  const s = process.env.BETTER_AUTH_SECRET;
  if (s) return s;
  if (isProd()) throw new Error("BETTER_AUTH_SECRET is required in production");
  return "local-development-secret-not-for-production-use";
}
