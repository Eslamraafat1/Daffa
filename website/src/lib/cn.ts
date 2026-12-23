export const cn = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");
import type { Locale } from "@/config/brand";
export type L<T = string> = { ar: T; en: T };
export const pick = <T,>(l: Locale | string, v: L<T>): T => (l === "en" ? v.en : v.ar);
