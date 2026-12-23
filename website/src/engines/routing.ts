import { haversineM, type LngLat } from "./geo";

export type Stop = { id: string; orderId: string; kind: "pickup" | "dropoff"; at: LngLat };
type Dist = (a: LngLat, b: LngLat) => number;

export function routeLength(start: LngLat, stops: readonly Stop[], dist: Dist = haversineM): number {
  let total = 0, prev = start;
  for (const s of stops) { total += dist(prev, s.at); prev = s.at; }
  return total;
}
/** A drop-off may never come before its own pickup. */
export function isValidSequence(stops: readonly Stop[]): boolean {
  const pickups = new Set(stops.filter((s) => s.kind === "pickup").map((s) => s.orderId));
  for (const s of stops) {
    if (s.kind === "pickup") pickups.delete(s.orderId);
    else if (pickups.has(s.orderId)) return false;
  }
  return true;
}
/** Nearest neighbour for a first route, then 2-opt until no reversal helps. */
export function sequenceStops(start: LngLat, stops: readonly Stop[], dist: Dist = haversineM): Stop[] {
  const left = [...stops], route: Stop[] = [];
  let at = start;
  while (left.length) {
    const waiting = new Set(left.filter((s) => s.kind === "pickup").map((s) => s.orderId));
    let best = -1, bestD = Infinity;
    left.forEach((s, i) => {
      if (s.kind === "dropoff" && waiting.has(s.orderId)) return;
      const d = dist(at, s.at);
      if (d < bestD) { bestD = d; best = i; }
    });
    const [next] = left.splice(best, 1);
    route.push(next!); at = next!.at;
  }
  let current = route, length = routeLength(start, route, dist), improved = true, guard = 0;
  while (improved && guard++ < 50) {
    improved = false;
    for (let i = 0; i < current.length - 1; i++) for (let j = i + 1; j < current.length; j++) {
      const candidate = [...current.slice(0, i), ...current.slice(i, j + 1).reverse(), ...current.slice(j + 1)];
      const l = routeLength(start, candidate, dist);
      if (l < length - 0.5 && isValidSequence(candidate)) { current = candidate; length = l; improved = true; }
    }
  }
  return current;
}
