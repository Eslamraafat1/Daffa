export type Day = { day: string; count: number; earnedMinor: number };
/** Fills quiet days with zeros, oldest first. Days are UTC because the server groups them that way. */
export function lastDays(rows: readonly Day[], n: number, now = new Date()): Day[] {
  return Array.from({ length: n }, (_, i) => { const day = new Date(now.getTime() - (n - 1 - i) * 86_400_000).toISOString().slice(0, 10); return rows.find((r) => r.day === day) ?? { day, count: 0, earnedMinor: 0 }; });
}
