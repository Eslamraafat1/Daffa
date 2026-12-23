/** Money is always an integer number of minor units plus a currency. Never a float. */
export const CURRENCIES = {
  EGP: { decimals: 2, ar: "ج.م", en: "EGP" },
  SAR: { decimals: 2, ar: "ر.س", en: "SAR" },
  AED: { decimals: 2, ar: "د.إ", en: "AED" },
  QAR: { decimals: 2, ar: "ر.ق", en: "QAR" },
  OMR: { decimals: 3, ar: "ر.ع", en: "OMR" },
  BHD: { decimals: 3, ar: "د.ب", en: "BHD" },
  KWD: { decimals: 3, ar: "د.ك", en: "KWD" },
} as const;
export type Currency = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as [Currency, ...Currency[]];

export function assertMinor(n: number): number {
  if (!Number.isSafeInteger(n)) throw new RangeError(`Money must be a safe integer in minor units, got ${n}`);
  return n;
}

/** Parse what a person typed ("12.5", "١٢٫٥", "1,200") without passing through a float. */
export function parseMoney(input: string, currency: Currency): number | null {
  const s = toLatinDigits(input).replace(/[\s,٬]/g, "").replace("٫", ".");
  const m = /^(\d+)(?:\.(\d*))?$/.exec(s);
  if (!m) return null;
  const d = CURRENCIES[currency].decimals;
  const frac = m[2] ?? "";
  if (frac.length > d) return null;
  const v = Number(m[1] + frac.padEnd(d, "0"));
  return Number.isSafeInteger(v) ? v : null;
}

/** Plain decimal string, exact. */
export function minorToDecimal(minor: number, currency: Currency): string {
  assertMinor(minor);
  const d = CURRENCIES[currency].decimals;
  const s = String(Math.abs(minor)).padStart(d + 1, "0");
  return `${minor < 0 ? "-" : ""}${s.slice(0, -d)}.${s.slice(-d)}`;
}

/** Human format: thousands separators, trims an all-zero fraction, Latin digits in both languages. */
export function formatMoney(minor: number, currency: Currency, locale: "ar" | "en" = "ar", opts: { symbol?: boolean; fixed?: boolean } = {}): string {
  const [i = "0", f = ""] = minorToDecimal(Math.abs(minor), currency).split(".");
  const int = i.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const num = `${minor < 0 ? "\u2212" : ""}${int}${!opts.fixed && /^0+$/.test(f) ? "" : `.${f}`}`;
  if (opts.symbol === false) return num;
  return locale === "ar" ? `${num} ${CURRENCIES[currency].ar}` : `${CURRENCIES[currency].en} ${num}`;
}

/** a*b/c with round-half-up, exact through BigInt. */
export function mulDiv(a: number, b: number, c: number): number {
  const n = BigInt(assertMinor(a)) * BigInt(assertMinor(b));
  const d = BigInt(assertMinor(c));
  const sign = n < 0n ? -1n : 1n;
  return assertMinor(Number(sign * ((sign * n * 2n + d) / (2n * d))));
}
export const bps = (amount: number, basisPoints: number) => mulDiv(amount, basisPoints, 10_000);

export function toLatinDigits(s: string): string {
  return s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (c) => String(c.charCodeAt(0) - 0x6f0));
}

/** Normalise a local or international number to E.164 for our seven countries. */
const DIAL: Record<string, { cc: string; re: RegExp }> = {
  EG: { cc: "20", re: /^1[0125]\d{8}$/ },
  SA: { cc: "966", re: /^5\d{8}$/ },
  AE: { cc: "971", re: /^5\d{8}$/ },
  OM: { cc: "968", re: /^[79]\d{7}$/ },
  BH: { cc: "973", re: /^[36]\d{7}$/ },
  KW: { cc: "965", re: /^[4569]\d{7}$/ },
  QA: { cc: "974", re: /^[3567]\d{7}$/ },
};
export function normalizePhone(input: string, country = "EG"): string | null {
  let s = toLatinDigits(input).replace(/[^\d+]/g, "");
  if (s.startsWith("00")) s = `+${s.slice(2)}`;
  if (s.startsWith("+")) {
    for (const { cc, re } of Object.values(DIAL)) if (s.startsWith(`+${cc}`) && re.test(s.slice(cc.length + 1).replace(/^0/, ""))) return `+${cc}${s.slice(cc.length + 1).replace(/^0/, "")}`;
    return null;
  }
  const d = DIAL[country];
  if (!d) return null;
  const local = s.replace(/^0/, "");
  if (d.re.test(local)) return `+${d.cc}${local}`;
  if (s.startsWith(d.cc) && d.re.test(s.slice(d.cc.length))) return `+${s}`;
  return null;
}
