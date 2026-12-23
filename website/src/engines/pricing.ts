import { bps, mulDiv, type Currency } from "../contract/money";
import type { PricingRuleInput, Quote } from "../contract/schemas";

export type PricingRule = PricingRuleInput & { currency: Currency; taxBps: number; minMarginBps: number };
export type PricingFacts = { distanceM: number; weightG: number; zoneTier: number; codMinor: number };

/**
 * Merchant price, driver payout and Daffa margin from one rule. Pure, integer-only.
 * Margin excludes tax, because tax is collected for the state and is never revenue.
 */
export function priceOrder(rule: PricingRule, f: PricingFacts): Quote {
  const extraM = Math.max(0, f.distanceM - rule.includedKm * 1000);
  const extraG = Math.max(0, f.weightG - rule.includedKg * 1000);
  const base = rule.baseMinor;
  const distance = mulDiv(rule.perKmMinor, extraM, 1000);
  const weight = mulDiv(rule.perKgMinor, extraG, 1000);
  const zone = bps(base + distance + weight, rule.tierStepBps * Math.max(0, f.zoneTier - 1));
  const cod = f.codMinor > 0 ? Math.max(rule.codFeeMinMinor, bps(f.codMinor, rule.codFeeBps)) : 0;
  const subtotal = base + distance + weight + zone + cod;
  const tax = bps(subtotal, rule.taxBps);
  const driverPayout = rule.driverBaseMinor + mulDiv(rule.driverPerKmMinor, f.distanceM, 1000) + mulDiv(rule.driverPerKgMinor, extraG, 1000)
    + (f.codMinor > 0 ? rule.driverCodMinor : 0);
  const margin = subtotal - driverPayout;
  const marginBps = subtotal > 0 ? mulDiv(margin, 10_000, subtotal) : 0;
  return {
    currency: rule.currency, priceMinor: subtotal + tax, subtotalMinor: subtotal, taxMinor: tax, codFeeMinor: cod,
    driverPayoutMinor: driverPayout, marginMinor: margin, marginBps, belowMinimum: marginBps < rule.minMarginBps,
    lines: ([["base", base], ["distance", distance], ["weight", weight], ["zone", zone], ["cod", cod], ["tax", tax]] as const)
      .filter(([, v]) => v !== 0).map(([key, minor]) => ({ key, minor })),
  };
}
