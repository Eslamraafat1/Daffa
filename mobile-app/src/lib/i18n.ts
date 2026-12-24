import type { Locale } from "@/contract/brand";
import { currentLang, prefs } from "./prefs";
export { iso, isArabic } from "./bidi";

/** Both languages sit side by side at the call site, so neither can be missing. */
export type Say = (ar: string, en: string) => string;
export function useI18n() {
  prefs.useValue((p) => p.lang);
  const lang = currentLang();
  const t: Say = (ar, en) => (lang === "ar" ? ar : en);
  return { lang, t, rtl: lang === "ar", dir: lang === "ar" ? -1 : 1, pick: <T,>(x: { ar: T; en: T }) => x[lang] };
}
export const say = (ar: string, en: string) => (currentLang() === "ar" ? ar : en);

export function when(isoDate: string, lang: Locale, style: "time" | "date" | "both" | "ago" = "both"): string {
  const d = new Date(isoDate), loc = lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB";
  if (style === "ago") {
    const m = Math.round((Date.now() - d.getTime()) / 60_000);
    if (m < 1) return lang === "ar" ? "الآن" : "now";
    if (m < 60) return lang === "ar" ? `منذ ${m} د` : `${m} min ago`;
    if (m < 24 * 60) return lang === "ar" ? `منذ ${Math.round(m / 60)} س` : `${Math.round(m / 60)} h ago`;
  }
  const date: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }, time: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" };
  return new Intl.DateTimeFormat(loc, style === "time" ? time : style === "both" ? { ...date, ...time } : date).format(d);
}
export const km = (m: number, lang: Locale) => (m < 1000 ? `${Math.round(m / 10) * 10} ${lang === "ar" ? "م" : "m"}` : `${(m / 1000).toFixed(m < 10_000 ? 1 : 0)} ${lang === "ar" ? "كم" : "km"}`);
export const kg = (g: number, lang: Locale) => `${Number((g / 1000).toFixed(2))} ${lang === "ar" ? "كجم" : "kg"}`;
/** Arabic counts change the noun: one, two, a few, many. */
export const plural = (n: number, lang: Locale, ar: [one: string, two: string, few: string, many: string], en: [one: string, many: string]) =>
  lang === "en" ? `${n} ${n === 1 ? en[0] : en[1]}` : n === 1 ? ar[0] : n === 2 ? ar[1] : n % 100 >= 3 && n % 100 <= 10 ? `${n} ${ar[2]}` : `${n} ${ar[3]}`;
/** "as" is the noun's place in the Arabic sentence: standing alone, after a verb, or after a preposition. */
export const parcels = (n: number, lang: Locale, as: "alone" | "object" | "after" = "alone") => (n === 0 ? (lang === "ar" ? "لا طرود" : "No parcels") : plural(n, lang, [as === "object" ? "طردًا واحدًا" : "طرد واحد", as === "alone" ? "طردان" : "طردين", "طرود", "طردًا"], ["parcel", "parcels"]));
