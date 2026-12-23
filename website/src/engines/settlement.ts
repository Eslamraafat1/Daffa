export type CashPosition = { heldMinor: number; limitMinor: number };
export function cashState({ heldMinor, limitMinor }: CashPosition): { usedBps: number; remainingMinor: number; level: "ok" | "near" | "blocked" } {
  const usedBps = limitMinor > 0 ? Math.min(10_000, Math.floor((heldMinor * 10_000) / limitMinor)) : 10_000;
  return { usedBps, remainingMinor: Math.max(0, limitMinor - heldMinor), level: heldMinor >= limitMinor ? "blocked" : usedBps >= 8000 ? "near" : "ok" };
}
export type StatementLine = { orderId: string; code: string; codMinor: number; priceMinor: number; deliveredAt: string; deposited: boolean };
/** Merchants are only paid from cash Daffa has actually received. Undeposited orders wait for the next batch. */
export function merchantStatement(lines: readonly StatementLine[]) {
  const ready = lines.filter((l) => l.codMinor === 0 || l.deposited);
  const codMinor = ready.reduce((a, l) => a + l.codMinor, 0), feesMinor = ready.reduce((a, l) => a + l.priceMinor, 0);
  const waitingMinor = lines.filter((l) => l.codMinor > 0 && !l.deposited).reduce((a, l) => a + l.codMinor - l.priceMinor, 0);
  return { ready, codMinor, feesMinor, netMinor: codMinor - feesMinor, waitingMinor };
}
