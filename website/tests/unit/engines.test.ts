import { describe, expect, it } from "vitest";
import { bps, formatMoney, minorToDecimal, mulDiv, normalizePhone, parseMoney } from "@/contract/money";
import { ORDER_STATUSES, TRANSITIONS, assertTransition, canTransition, IllegalTransitionError } from "@/contract/status";
import { priceOrder, type PricingRule } from "@/engines/pricing";
import { assignBatch, blockersFor, rankDrivers, type DispatchDriver, type DispatchOrder } from "@/engines/dispatch";
import { isValidSequence, routeLength, sequenceStops, type Stop } from "@/engines/routing";
import { assertBalanced, deliveryEntries, depositEntries, payoutEntries, reversalEntries, UnbalancedError } from "@/engines/ledger";
import { cashState, merchantStatement } from "@/engines/settlement";
import { haversineM, pointInPolygon } from "@/engines/geo";

describe("money", () => {
  it("respects 2 and 3 decimal currencies", () => {
    expect(parseMoney("12.5", "EGP")).toBe(1250);
    expect(parseMoney("12.5", "KWD")).toBe(12500);
    expect(parseMoney("1.234", "OMR")).toBe(1234);
    expect(parseMoney("1.234", "SAR")).toBeNull();
    expect(minorToDecimal(5, "BHD")).toBe("0.005");
    expect(minorToDecimal(-105, "EGP")).toBe("-1.05");
    expect(formatMoney(1234500, "EGP", "en")).toBe("EGP 12,345");
    expect(formatMoney(1500, "KWD", "ar")).toBe("1.500 د.ك");
  });
  it("reads Arabic digits and separators", () => expect(parseMoney("١٬٢٣٤٫٥٠", "EGP")).toBe(123450));
  it("rejects floats and rubbish", () => { expect(() => minorToDecimal(1.5, "EGP")).toThrow(); expect(parseMoney("12a", "EGP")).toBeNull(); expect(parseMoney("-3", "EGP")).toBeNull(); });
  it("rounds half up exactly, both signs", () => { expect(mulDiv(5, 1, 2)).toBe(3); expect(mulDiv(-5, 1, 2)).toBe(-3); expect(bps(999_999_999, 1400)).toBe(140_000_000); });
  it("normalises phones to E.164", () => {
    expect(normalizePhone("010 1234 5678", "EG")).toBe("+201012345678");
    expect(normalizePhone("٠٥٠١٢٣٤٥٦٧", "SA")).toBe("+966501234567");
    expect(normalizePhone("00971501234567", "EG")).toBe("+971501234567");
    expect(normalizePhone("123", "EG")).toBeNull();
  });
});

describe("order state machine", () => {
  it("walks the happy path", () => { const p = ["draft", "confirmed", "offering", "assigned", "picked_up", "in_transit", "out_for_delivery", "delivered"] as const; p.slice(1).forEach((s, i) => expect(canTransition(p[i]!, s)).toBe(true)); });
  it("only cancels before pickup", () => { for (const s of ORDER_STATUSES) expect(canTransition(s, "cancelled")).toBe(["draft", "confirmed", "offering", "assigned"].includes(s)); });
  it("rejects illegal moves with a clear error", () => { expect(() => assertTransition("confirmed", "delivered")).toThrow(IllegalTransitionError); expect(() => assertTransition("delivered", "returning")).toThrow(/final/); });
  it("reaches every status from draft", () => { const seen = new Set(["draft"]); const q = ["draft"] as (keyof typeof TRANSITIONS)[]; while (q.length) for (const n of TRANSITIONS[q.pop()!]) if (!seen.has(n)) { seen.add(n); q.push(n); } expect(seen.size).toBe(ORDER_STATUSES.length); });
});

const rule: PricingRule = { currency: "EGP", taxBps: 1400, minMarginBps: 1500, baseMinor: 4500, includedKm: 5, perKmMinor: 300, includedKg: 3, perKgMinor: 400, tierStepBps: 1000, codFeeBps: 100, codFeeMinMinor: 500, driverBaseMinor: 2500, driverPerKmMinor: 250, driverPerKgMinor: 200, driverCodMinor: 200 };
describe("pricing", () => {
  it("adds up line by line", () => {
    const q = priceOrder(rule, { distanceM: 12_000, weightG: 5000, zoneTier: 2, codMinor: 100_000 });
    expect(q.lines.reduce((a, l) => a + l.minor, 0)).toBe(q.priceMinor);
    expect(q.subtotalMinor).toBe(4500 + 2100 + 800 + 740 + 1000);
    expect(q.driverPayoutMinor + q.marginMinor + q.taxMinor).toBe(q.priceMinor);
  });
  it("charges no COD fee on prepaid orders", () => expect(priceOrder(rule, { distanceM: 1000, weightG: 500, zoneTier: 1, codMinor: 0 }).codFeeMinor).toBe(0));
  it("warns when the margin drops under the minimum", () => { expect(priceOrder({ ...rule, driverBaseMinor: 4400 }, { distanceM: 5000, weightG: 1000, zoneTier: 1, codMinor: 0 }).belowMinimum).toBe(true); expect(priceOrder(rule, { distanceM: 5000, weightG: 1000, zoneTier: 1, codMinor: 0 }).belowMinimum).toBe(false); });
  it("stays integer for 3-decimal currencies over many inputs", () => { for (let i = 1; i < 400; i++) { const q = priceOrder({ ...rule, currency: "KWD", taxBps: 0 }, { distanceM: i * 137, weightG: i * 91, zoneTier: 1 + (i % 4), codMinor: i * 333 }); expect(Number.isInteger(q.priceMinor)).toBe(true); expect(q.driverPayoutMinor + q.marginMinor + q.taxMinor).toBe(q.priceMinor); } });
});

const order: DispatchOrder = { id: "o1", pickup: [31.2357, 30.0444], dropoff: [31.33, 30.06], weightKg: 4, vehicle: "car", country: "EG", codMinor: 50_000 };
const drv = (id: string, o: Partial<DispatchDriver> = {}): DispatchDriver => ({ id, position: [31.24, 30.05], country: "EG", vehicle: "car", capacityKg: 100, loadKg: 0, activeOrders: 0, maxOrders: 8, online: true, verified: true, reliability: 900, idleMinutes: 10, cashHeldMinor: 0, cashLimitMinor: 500_000, ...o });
describe("dispatch", () => {
  it("explains every rejection", () => {
    expect(blockersFor(order, drv("a", { online: false, verified: false }))).toEqual(["offline", "unverified"]);
    expect(blockersFor(order, drv("a", { vehicle: "bike" }))).toContain("vehicle_too_small");
    expect(blockersFor(order, drv("a", { capacityKg: 3 }))).toContain("over_capacity");
    expect(blockersFor(order, drv("a", { cashHeldMinor: 480_000 }))).toContain("cash_limit");
    expect(blockersFor(order, drv("a", { country: "SA" }))).toContain("wrong_zone");
  });
  it("prefers the nearer driver, all else equal", () => expect(rankDrivers(order, [drv("far", { position: [31.4, 30.1] }), drv("near")]).ranked[0]!.driverId).toBe("near"));
  it("prefers the driver who has waited longer, all else equal", () => expect(rankDrivers(order, [drv("a", { idleMinutes: 0 }), drv("b", { idleMinutes: 55 })]).ranked[0]!.driverId).toBe("b"));
  it("stores reasons that sum to the score", () => { const r = rankDrivers(order, [drv("a")]).ranked[0]!; expect(r.reasons.reduce((a, x) => a + x.points, 0)).toBeCloseTo(r.score, 5); expect(r.reasons).toHaveLength(5); });
  it("is deterministic on ties", () => expect(rankDrivers(order, [drv("b"), drv("a")]).ranked.map((r) => r.driverId)).toEqual(["a", "b"]));
  it("batches without breaking capacity, and leaves impossible orders unassigned", () => {
    const orders = Array.from({ length: 5 }, (_, i) => ({ ...order, id: `o${i}`, weightKg: 40, codMinor: 0 }));
    const res = assignBatch(orders, [drv("a"), drv("b")]);
    expect(res.filter((r) => r.driverId === "a")).toHaveLength(2); expect(res.filter((r) => r.driverId === "b")).toHaveLength(2); expect(res.filter((r) => !r.driverId)).toHaveLength(1);
  });
});

describe("routing", () => {
  const start = [31.2, 30.0] as const;
  const stops: Stop[] = [[31.30, 30.0], [31.22, 30.0], [31.28, 30.0], [31.24, 30.0], [31.26, 30.0]].map((at, i) => ({ id: `s${i}`, orderId: `o${i}`, kind: "dropoff", at: at as [number, number] }));
  it("orders a line of stops perfectly", () => expect(sequenceStops(start, stops).map((s) => s.id)).toEqual(["s1", "s3", "s4", "s2", "s0"]));
  it("never drops before pickup and never beats itself worse", () => {
    const mixed: Stop[] = []; for (let i = 0; i < 6; i++) { const r = (k: number) => 31.2 + ((i * 37 + k * 53) % 100) / 500; mixed.push({ id: `d${i}`, orderId: `o${i}`, kind: "dropoff", at: [r(1), 30 + ((i * 29) % 100) / 700] }, { id: `p${i}`, orderId: `o${i}`, kind: "pickup", at: [r(2), 30 + ((i * 61) % 100) / 700] }); }
    const out = sequenceStops(start, mixed); expect(isValidSequence(out)).toBe(true); expect(out).toHaveLength(12);
    const naive = [...mixed].sort((a, b) => a.kind === b.kind ? 0 : a.kind === "pickup" ? -1 : 1); expect(routeLength(start, out)).toBeLessThanOrEqual(routeLength(start, naive));
  });
  it("handles none", () => expect(sequenceStops(start, [])).toEqual([]));
});

describe("ledger", () => {
  const d = { merchantId: "m", driverId: "d", codMinor: 100_000, priceMinor: 8_000, taxMinor: 982, driverPayoutMinor: 4_100 };
  it("balances delivery, deposit, payout and reversal", () => { for (const e of [deliveryEntries(d), depositEntries("d", 100_000), payoutEntries("merchant", "m", 92_000), reversalEntries(deliveryEntries(d))]) expect(() => assertBalanced(e)).not.toThrow(); });
  it("nets every balance to zero after full settlement, leaving only margin and tax", () => {
    const all = [...deliveryEntries(d), ...depositEntries("d", 100_000), ...payoutEntries("merchant", "m", 92_000), ...payoutEntries("driver", "d", 4_100)];
    const bal = (k: string) => all.filter((e) => e.account === k).reduce((a, e) => a + e.amountMinor, 0);
    expect([bal("driver_cash"), bal("merchant_payable"), bal("driver_payable")]).toEqual([0, 0, 0]);
    expect(bal("daffa_cash")).toBe(8_000 - 4_100); expect(-(bal("revenue") + bal("driver_cost"))).toBe(8_000 - 982 - 4_100);
  });
  it("works for prepaid orders", () => expect(deliveryEntries({ ...d, codMinor: 0 }).some((e) => e.account === "driver_cash")).toBe(false));
  it("refuses an unbalanced transaction", () => expect(() => assertBalanced([{ account: "revenue", ownerId: null, amountMinor: 5 }, { account: "daffa_cash", ownerId: null, amountMinor: -4 }])).toThrow(UnbalancedError));
});

describe("settlement and geo", () => {
  it("blocks a driver at the cash limit", () => { expect(cashState({ heldMinor: 500, limitMinor: 500 }).level).toBe("blocked"); expect(cashState({ heldMinor: 420, limitMinor: 500 }).level).toBe("near"); expect(cashState({ heldMinor: 0, limitMinor: 0 }).level).toBe("blocked"); });
  it("pays merchants only from deposited cash", () => { const s = merchantStatement([{ orderId: "1", code: "a", codMinor: 1000, priceMinor: 100, deliveredAt: "", deposited: true }, { orderId: "2", code: "b", codMinor: 500, priceMinor: 100, deliveredAt: "", deposited: false }, { orderId: "3", code: "c", codMinor: 0, priceMinor: 90, deliveredAt: "", deposited: false }]); expect(s.netMinor).toBe(810); expect(s.waitingMinor).toBe(400); });
  it("measures Cairo to Alexandria", () => { const m = haversineM([31.2357, 30.0444], [29.9187, 31.2001]); expect(m).toBeGreaterThan(175_000); expect(m).toBeLessThan(185_000); });
  it("tests polygons", () => { const sq = [[0, 0], [2, 0], [2, 2], [0, 2]] as [number, number][]; expect(pointInPolygon([1, 1], sq)).toBe(true); expect(pointInPolygon([3, 1], sq)).toBe(false); });
});
