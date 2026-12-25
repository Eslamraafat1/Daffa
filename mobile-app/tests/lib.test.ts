import { describe, expect, it } from "vitest";
import { codeFrom } from "@/lib/code";
import { lastDays } from "@/lib/days";
import { iso } from "@/lib/bidi";
import { fitSize } from "@/lib/fit";
import { sseParser } from "@/lib/sse";
import { toPoint, trim, type Point } from "@/location/points";
import { boundsOf, distance, foldPath, plot, sliceLine, type LngLat } from "@/map/line";
import { printStyle, type Inks, type MapStyle } from "@/map/print-style";

describe("codeFrom", () => {
  it("reads a bare code however it was typed", () => { for (const s of ["DF2345ABCDEF", " df-2345-abcd-ef ", "DF٢٣٤٥ABCDEF"]) expect(codeFrom(s)).toBe("DF2345ABCDEF"); });
  it("reads a tracking link from a QR or a shared message", () => { expect(codeFrom("https://daffa.example/ar/track/DF2345ABCDEF?x=1")).toBe("DF2345ABCDEF"); expect(codeFrom("daffa:///track/df2345abcdef")).toBe("DF2345ABCDEF"); });
  it("refuses anything else", () => { for (const s of ["", "DF123", "XX2345ABCDEF", "DF2345ABCDEFG", "DF0145ABCDEF", "https://evil.example/DF2345ABCDEF"]) expect(codeFrom(s)).toBeNull(); });
});
describe("iso", () => {
  it("lays Arabic amounts out from the right, with the sign on the number", () => { expect(iso("366 ج.م")).toBe("\u2067366 ج.م\u2069"); expect(iso("1.5 كجم")).toBe("\u20671.5 كجم\u2069"); expect(iso("\u221212.50 ج.م")).toBe("\u2067\u2066\u221212.50\u2069 ج.م\u2069"); });
  it("keeps codes, phones and Latin prices left to right", () => { for (const s of ["+201001000002", "DF2345ABCDEF", "EGP 366"]) expect(iso(s)).toBe(`\u2066${s}\u2069`); });
});
describe("fitSize", () => {
  it("keeps a short sum large and shrinks a long one", () => { expect(fitSize("EGP 8", 46, 350)).toBe(46); const s = fitSize("EGP 1,248.50", 50, 190); expect(s).toBeLessThan(30); expect(s).toBeGreaterThan(20); });
  it("leaves room for a larger text setting", () => { expect(fitSize("OMR 12.345", 50, 190, 1.35)).toBeLessThan(fitSize("OMR 12.345", 50, 190)); });
});
describe("lastDays", () => {
  it("fills quiet days, oldest first", () => { const d = lastDays([{ day: "2026-03-01", count: 2, earnedMinor: 900 }], 3, new Date("2026-03-02T10:00:00Z")); expect(d.map((x) => [x.day, x.earnedMinor])).toEqual([["2026-02-28", 0], ["2026-03-01", 900], ["2026-03-02", 0]]); });
});
describe("sseParser", () => {
  it("joins events split across chunks and ignores comments", () => { const got: string[] = [], feed = sseParser((s) => got.push(s)); feed(": hi\n\nda"); feed('ta: {"a":1}\n'); feed('\ndata: {"b":2}\r\n\r\n'); expect(got).toEqual(['{"a":1}', '{"b":2}']); });
});
describe("location points", () => {
  it("turns unknown heading and speed into null", () => { expect(toPoint({ coords: { latitude: 30, longitude: 31, heading: -1, speed: Number.NaN }, timestamp: 0 })).toEqual({ lat: 30, lng: 31, heading: null, speed: null, at: "1970-01-01T00:00:00.000Z" }); });
  it("keeps a long shift bounded and never loses the newest point", () => { const many: Point[] = Array.from({ length: 900 }, (_, i) => ({ lat: i, lng: 0, heading: null, speed: null, at: "" })), t = trim(many, 600); expect(t.length).toBeLessThanOrEqual(600); expect(t.at(-1)).toBe(many.at(-1)); });
});
describe("route line", () => {
  const line: LngLat[] = [[0, 0], [2, 0], [2, 2]];
  it("draws by length", () => { expect(sliceLine(line, 0.25)).toEqual([[0, 0], [1, 0]]); expect(sliceLine(line, 0.75)).toEqual([[0, 0], [2, 0], [2, 1]]); expect(sliceLine(line, 1)).toEqual(line); });
  it("fits every stop on the sheet", () => { for (const p of plot([[31.2, 30.0], [31.3, 30.1], [31.25, 29.9]], 320, 150)) { expect(p.x).toBeGreaterThanOrEqual(25.9); expect(p.x).toBeLessThanOrEqual(294.1); expect(p.y).toBeGreaterThanOrEqual(25.9); expect(p.y).toBeLessThanOrEqual(124.1); } });
  it("survives a single stop and stops in one place", () => { expect(plot([[31, 30]], 300, 150)).toHaveLength(1); expect(foldPath(plot([[31, 30], [31, 30]], 300, 150))).not.toMatch(/NaN|Infinity/); });
  it("measures with the street factor", () => { const m = distance([[31.2357, 30.0444], [31.2357, 30.0534]]); expect(m).toBeGreaterThan(1340); expect(m).toBeLessThan(1365); });
  it("bounds hold every point", () => { const [w, s, e, n] = boundsOf(line); expect([w < 0, s < 0, e > 2, n > 2]).toEqual([true, true, true, true]); });
});
describe("printStyle", () => {
  const inks: Inks = { paper: "#p", water: "#w", green: "#g", block: "#b", building: "#u", road: "#r", casing: "#c", ink: "#i", halo: "#h" };
  const base = { version: 8, sources: { omt: { type: "vector", attribution: "© OSM" } }, layers: [{ id: "background", type: "background" }, { id: "water", type: "fill", source: "omt" }, { id: "label_city", type: "symbol", source: "omt", layout: {} }, { id: "highway-shield-us", type: "symbol", source: "omt" }] } as unknown as MapStyle;
  it("recolours, translates labels, drops shields and keeps the attribution", () => { const s = printStyle(base, inks, "ar"), j = JSON.stringify(s); expect(s.layers.map((l) => l.id)).toEqual(["background", "water", "label_city"]); expect(j).toContain('"fill-color":"#w"'); expect(j).toContain("name:ar"); expect(s.sources).toEqual(base.sources); });
  it("is blank paper until the style arrives", () => { expect(printStyle(undefined, inks, "en").layers).toHaveLength(1); });
});
