import "server-only";
import bwipjs from "bwip-js/node";
import { brand } from "@/config/brand";
export type Codes = { bar: string; qr: string };
/** Real Code 128 of the tracking code, and a QR that opens public tracking. Both as SVG so they stay sharp on thermal paper. */
export function codesFor(code: string): Codes {
  return { bar: bwipjs.toSVG({ bcid: "code128", text: code, height: 14, includetext: false }).replace("<svg ", '<svg preserveAspectRatio="none" '), qr: bwipjs.toSVG({ bcid: "qrcode", text: `${brand.url}/ar/track/${code}`, eclevel: "M" } as never) };
}
