import type { Currency } from "@/contract";
import { formatMoney } from "@/contract/money";
/** Every time is shown in the local time of the country the work happens in, in Latin digits. */
export const TZ: Record<string, string> = { EG: "Africa/Cairo", SA: "Asia/Riyadh", AE: "Asia/Dubai", OM: "Asia/Muscat", BH: "Asia/Bahrain", KW: "Asia/Kuwait", QA: "Asia/Qatar" };
const KINDS = {
  date: { day: "numeric", month: "short", year: "numeric" }, day: { day: "numeric", month: "short" }, time: { hour: "numeric", minute: "2-digit" },
  full: { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }, month: { month: "long", year: "numeric" }, weekday: { weekday: "long", day: "numeric", month: "long" },
} satisfies Record<string, Intl.DateTimeFormatOptions>;
const cache = new Map<string, Intl.DateTimeFormat>();
export function fmtDate(at: string | Date, l: string, kind: keyof typeof KINDS = "full", country = "EG", tz?: string): string {
  const zone = tz ?? TZ[country] ?? "UTC", k = `${l}|${kind}|${zone}`;
  let f = cache.get(k); if (!f) cache.set(k, (f = new Intl.DateTimeFormat(l === "en" ? "en-GB" : "ar-EG-u-nu-latn", { ...KINDS[kind], timeZone: zone, ...("hour" in KINDS[kind] ? { hour12: true } : {}) })));
  return f.format(typeof at === "string" ? new Date(at) : at);
}
export function ago(at: string, l: string, now = Date.now()): string {
  const s = Math.round((new Date(at).getTime() - now) / 1000), a = Math.abs(s), r = new Intl.RelativeTimeFormat(l === "en" ? "en" : "ar-EG-u-nu-latn", { numeric: "auto" });
  return a < 60 ? r.format(Math.min(0, s), "second") : a < 3600 ? r.format(Math.round(s / 60), "minute") : a < 86_400 ? r.format(Math.round(s / 3600), "hour") : r.format(Math.round(s / 86_400), "day");
}
export const money = (minor: number, c: Currency, l: string, o?: Parameters<typeof formatMoney>[3]) => formatMoney(minor, c, l === "en" ? "en" : "ar", o);
export const num = (n: number) => n.toLocaleString("en-US");
export const kg = (g: number, l: string) => `${(g / 1000).toLocaleString("en-US", { maximumFractionDigits: 2 })} ${l === "en" ? "kg" : "كجم"}`;
export const km = (m: number, l: string) => `${(m / 1000).toLocaleString("en-US", { maximumFractionDigits: m < 10_000 ? 1 : 0 })} ${l === "en" ? "km" : "كم"}`;
export const pct = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
/** +201001234567 → +20 100 123 4567 */
export const phone = (p: string | null | undefined) => (p ?? "").replace(/^(\+20|\+9\d\d)(\d{2,3})(\d{3})(\d+)$/, "$1 $2 $3 $4");
/** Tracking codes read easier in groups; copying and searching always use the plain code. */
export const group = (code: string) => code.replace(/^(DF)(.+)$/, (_, a: string, b: string) => `${a} ${b.replace(/(.{4})(?=.)/g, "$1 ")}`);
/** Arabic counted nouns: forms are [one, two, few 3–10, many 11+]. English: [one, many]. */
export function count(n: number, l: string, ar: [string, string, string, string], en: [string, string]): string {
  if (l === "en") return `${num(n)} ${n === 1 ? en[0] : en[1]}`;
  const m = n % 100; return n === 1 ? ar[0] : n === 2 ? ar[1] : `${num(n)} ${m >= 3 && m <= 10 ? ar[2] : ar[3]}`;
}
export const parcels = (n: number, l: string) => count(n, l, ["شحنة واحدة", "شحنتان", "شحنات", "شحنة"], ["parcel", "parcels"]);
