import { assertMinor } from "../contract/money";

export const ACCOUNT_KINDS = ["driver_cash", "merchant_payable", "driver_payable", "daffa_cash", "revenue", "driver_cost", "tax_payable"] as const;
export type AccountKind = (typeof ACCOUNT_KINDS)[number];
/** Positive = debit, negative = credit. */
export type Entry = { account: AccountKind; ownerId: string | null; amountMinor: number };
export class UnbalancedError extends Error { readonly code = "unbalanced_transaction"; }

export function assertBalanced(entries: readonly Entry[]): void {
  if (entries.length < 2) throw new UnbalancedError("A ledger transaction needs at least two entries");
  const sum = entries.reduce((a, e) => a + assertMinor(e.amountMinor), 0);
  if (sum !== 0) throw new UnbalancedError(`Ledger transaction is off by ${sum}`);
}
const make = (rows: Entry[]) => { const e = rows.filter((r) => r.amountMinor !== 0); assertBalanced(e); return e; };

/** Delivered: cash sits with the driver, the merchant is owed COD minus our price, the driver has earned. */
export const deliveryEntries = (p: { merchantId: string; driverId: string; codMinor: number; priceMinor: number; taxMinor: number; driverPayoutMinor: number }) => make([
  { account: "driver_cash", ownerId: p.driverId, amountMinor: p.codMinor },
  { account: "merchant_payable", ownerId: p.merchantId, amountMinor: p.priceMinor - p.codMinor },
  { account: "revenue", ownerId: null, amountMinor: -(p.priceMinor - p.taxMinor) },
  { account: "tax_payable", ownerId: null, amountMinor: -p.taxMinor },
  { account: "driver_cost", ownerId: null, amountMinor: p.driverPayoutMinor },
  { account: "driver_payable", ownerId: p.driverId, amountMinor: -p.driverPayoutMinor },
]);
export const depositEntries = (driverId: string, amount: number) => make([
  { account: "daffa_cash", ownerId: null, amountMinor: amount },
  { account: "driver_cash", ownerId: driverId, amountMinor: -amount },
]);
export const payoutEntries = (party: "merchant" | "driver", ownerId: string, amount: number) => make([
  { account: party === "merchant" ? "merchant_payable" : "driver_payable", ownerId, amountMinor: amount },
  { account: "daffa_cash", ownerId: null, amountMinor: -amount },
]);
/** The ledger is append-only: a mistake is fixed by its mirror image, never by an edit. */
export const reversalEntries = (entries: readonly Entry[]) => make(entries.map((e) => ({ ...e, amountMinor: -e.amountMinor })));
