export const isArabic = (s: string) => /[\u0600-\u06FF]/.test(s);
/**
 * Isolates a code, phone or price so mixed text keeps its order: "366 ج.م" starts from the right, a phone from the left.
 * The direction is in the string because Android and the web build ignore `writingDirection` on Text.
 */
export const iso = (s: string) => (isArabic(s) ? `\u2067${s.replace(/^[+\u2212-][\d.,]+/, "\u2066$&\u2069")}\u2069` : `\u2066${s}\u2069`);
