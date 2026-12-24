export type LngLat = [lng: number, lat: number];
/** The first `t` (0 to 1) of a line by length, so a route can draw itself. */
export function sliceLine(line: readonly LngLat[], t: number): LngLat[] {
  if (line.length < 2 || t >= 1) return [...line]; if (t <= 0) return [line[0]!, line[0]!];
  const seg = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i]![0], p[1] - line[i]![1])), target = seg.reduce((a, b) => a + b, 0) * t, out: LngLat[] = [line[0]!]; let done = 0;
  for (let i = 0; i < seg.length; i++) { const a = line[i]!, b = line[i + 1]!, s = seg[i]!; if (done + s < target) { out.push(b); done += s; continue; } const f = s ? (target - done) / s : 0; out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); break; }
  return out;
}
export function boundsOf(points: readonly LngLat[]): [west: number, south: number, east: number, north: number] {
  const x = points.map((p) => p[0]), y = points.map((p) => p[1]), pad = 0.004; return [Math.min(...x) - pad, Math.min(...y) - pad, Math.max(...x) + pad, Math.max(...y) + pad];
}
/** Places coordinates on a w×h sheet, true to shape, north up. Latitude is stretched so the map is not squashed. */
export function plot(points: readonly LngLat[], w: number, h: number, pad = 26): { x: number; y: number }[] {
  if (!points.length || w <= 0 || h <= 0) return [];
  const k = Math.cos((points.reduce((a, p) => a + p[1], 0) / points.length) * (Math.PI / 180)), xs = points.map((p) => p[0] * k), ys = points.map((p) => -p[1]);
  const x0 = Math.min(...xs), y0 = Math.min(...ys), dx = Math.max(...xs) - x0 || 1e-6, dy = Math.max(...ys) - y0 || 1e-6, s = Math.min((w - pad * 2) / dx, (h - pad * 2) / dy);
  return points.map((_, i) => ({ x: (w - dx * s) / 2 + (xs[i]! - x0) * s, y: (h - dy * s) / 2 + (ys[i]! - y0) * s }));
}
/** Straight street-like legs with softened corners: the brand's folded route line. */
export function foldPath(p: readonly { x: number; y: number }[], r = 12): string {
  if (p.length < 2) return "";
  const pts: { x: number; y: number }[] = [p[0]!];
  for (let i = 1; i < p.length; i++) { const a = p[i - 1]!, b = p[i]!, dx = b.x - a.x, dy = b.y - a.y; if (Math.abs(dx) > 14 && Math.abs(dy) > 14) { const m = Math.abs(dx) > Math.abs(dy) ? { x: a.x + dx * 0.5, y: a.y } : { x: a.x, y: a.y + dy * 0.5 }; pts.push(m, Math.abs(dx) > Math.abs(dy) ? { x: m.x, y: b.y } : { x: b.x, y: m.y }); } pts.push(b); }
  let d = `M${pts[0]!.x.toFixed(1)} ${pts[0]!.y.toFixed(1)}`;
  for (let i = 1; i < pts.length - 1; i++) { const a = pts[i - 1]!, b = pts[i]!, c = pts[i + 1]!, l1 = Math.hypot(b.x - a.x, b.y - a.y) || 1, l2 = Math.hypot(c.x - b.x, c.y - b.y) || 1, q1 = Math.min(r, l1 / 2) / l1, q2 = Math.min(r, l2 / 2) / l2; d += ` L${(b.x + (a.x - b.x) * q1).toFixed(1)} ${(b.y + (a.y - b.y) * q1).toFixed(1)} Q${b.x.toFixed(1)} ${b.y.toFixed(1)} ${(b.x + (c.x - b.x) * q2).toFixed(1)} ${(b.y + (c.y - b.y) * q2).toFixed(1)}`; }
  const e = pts.at(-1)!; return `${d} L${e.x.toFixed(1)} ${e.y.toFixed(1)}`;
}
/** Rough road length of a line in metres: straight legs with the same 1.35 street factor the pricing engine uses. */
export function distance(line: readonly LngLat[]): number {
  const rad = Math.PI / 180; let m = 0;
  for (let i = 1; i < line.length; i++) { const [x1, y1] = line[i - 1]!, [x2, y2] = line[i]!, h = Math.sin(((y2 - y1) * rad) / 2) ** 2 + Math.cos(y1 * rad) * Math.cos(y2 * rad) * Math.sin(((x2 - x1) * rad) / 2) ** 2; m += 12_742_000 * Math.asin(Math.min(1, Math.sqrt(h))); }
  return Math.round(m * 1.35);
}
