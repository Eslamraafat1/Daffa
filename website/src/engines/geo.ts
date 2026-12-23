export type LngLat = readonly [lng: number, lat: number];
const R = 6_371_000;
const rad = (d: number) => (d * Math.PI) / 180;
export function haversineM(a: LngLat, b: LngLat): number {
  const dLat = rad(b[1] - a[1]), dLng = rad(b[0] - a[0]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[1])) * Math.cos(rad(b[1])) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.min(1, Math.sqrt(h))));
}
/** Straight line to road distance. 1.35 suits dense Arab-city street grids when no routing API is configured. */
export const ROAD_FACTOR = 1.35;
export const roadM = (a: LngLat, b: LngLat) => Math.round(haversineM(a, b) * ROAD_FACTOR);
export function pointInPolygon(p: LngLat, poly: readonly LngLat[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!, [xj, yj] = poly[j]!;
    if (yi > p[1] !== yj > p[1] && p[0] < ((xj - xi) * (p[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
/** Bearing-aware share of extra distance a detour adds: 0 = perfectly on the way. */
export function detourM(from: LngLat, via: LngLat, to: LngLat): number {
  return Math.max(0, haversineM(from, via) + haversineM(via, to) - haversineM(from, to));
}
