import { brand } from "../contract/brand";
import { toLatinDigits } from "../contract/money";
const CODE = new RegExp(`^${brand.trackingPrefix}[2-9A-Z]{10}$`);
/** Finds a tracking code in whatever was scanned, typed or pasted: a bare code, or a tracking link from a QR. */
export function codeFrom(raw: string): string | null {
  const s = toLatinDigits(raw).trim().toUpperCase(), link = /\/TRACK\/([A-Z0-9]{12})(?![A-Z0-9])/.exec(s)?.[1] ?? s.replace(/[\s-]/g, "");
  return CODE.test(link) ? link : null;
}
