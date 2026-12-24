export type Point = { lat: number; lng: number; heading: number | null; speed: number | null; at: string };
export type Fix = { coords: { latitude: number; longitude: number; heading: number | null; speed: number | null }; timestamp: number };
const inRange = (n: number | null, lo: number, hi: number) => (n != null && Number.isFinite(n) && n >= lo && n <= hi ? n : null);
/** Phones report -1 or NaN when they do not know. The API wants null. */
export const toPoint = (f: Fix): Point => ({ lat: f.coords.latitude, lng: f.coords.longitude, heading: inRange(f.coords.heading, 0, 360), speed: inRange(f.coords.speed, 0, 100), at: new Date(f.timestamp).toISOString() });
/** Without signal a long shift could grow without limit: keep the newest, thin out the oldest half. */
export function trim(points: Point[], max = 600): Point[] { if (points.length <= max) return points; const half = Math.floor(points.length / 2); return [...points.slice(0, half).filter((_, i) => i % 2 === 0), ...points.slice(half)].slice(-max); }
