import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";
import type { Currency, PayoutMethod } from "@/contract";
import { assertBalanced, deliveryEntries, depositEntries, payoutEntries, reversalEntries, type AccountKind, type Entry } from "@/engines/ledger";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { conflict, invalid, notFound, uid } from "../util";
import { audit, merchantUserIds, notifyUsers, queueWebhook, type Actor, type Conn, type OrderRow, type Tx } from "./core";

export async function postTransaction(tx: Tx, p: { kind: string; currency: Currency; entries: Entry[]; key: string; orderId?: string; payoutId?: string; memo?: string; reversesId?: string; by?: string | null }) {
  assertBalanced(p.entries);
  const id = uid("ltx");
  const [row] = await tx.insert(s.ledgerTransactions).values({ id, kind: p.kind, memo: p.memo, orderId: p.orderId, payoutId: p.payoutId, reversesId: p.reversesId, idempotencyKey: p.key, createdBy: p.by ?? null }).onConflictDoNothing().returning();
  if (!row) throw conflict("already_posted", "This money movement was already recorded");
  const rows = [];
  for (const e of p.entries) {
    const ownerId = e.ownerId ?? "";
    await tx.insert(s.ledgerAccounts).values({ id: uid("acc"), kind: e.account, ownerId, currency: p.currency }).onConflictDoNothing();
    const [acc] = await tx.select({ id: s.ledgerAccounts.id }).from(s.ledgerAccounts).where(and(eq(s.ledgerAccounts.kind, e.account), eq(s.ledgerAccounts.ownerId, ownerId), eq(s.ledgerAccounts.currency, p.currency)));
    rows.push({ id: uid("len"), transactionId: id, accountId: acc!.id, amountMinor: e.amountMinor, currency: p.currency });
  }
  await tx.insert(s.ledgerEntries).values(rows);
  return id;
}
/** Signed balance, debit positive. */
export async function balance(db: Conn, kind: AccountKind, ownerId: string | null, currency: Currency): Promise<number> {
  const [r] = await db.select({ v: sql<string>`coalesce(sum(${s.ledgerEntries.amountMinor}),0)` }).from(s.ledgerEntries).innerJoin(s.ledgerAccounts, eq(s.ledgerAccounts.id, s.ledgerEntries.accountId)).where(and(eq(s.ledgerAccounts.kind, kind), eq(s.ledgerAccounts.ownerId, ownerId ?? ""), eq(s.ledgerAccounts.currency, currency)));
  return Number(r?.v ?? 0);
}
export async function heldByDrivers(db: Conn, driverIds: string[]): Promise<Map<string, number>> {
  if (!driverIds.length) return new Map();
  const rows = await db.select({ id: s.codCollections.driverId, v: sql<string>`sum(${s.codCollections.amountMinor})` }).from(s.codCollections).where(and(inArray(s.codCollections.driverId, driverIds), eq(s.codCollections.status, "held"))).groupBy(s.codCollections.driverId);
  return new Map(rows.map((r) => [r.id, Number(r.v)]));
}

/** Runs inside the delivery transaction, so an order is never "delivered" without its money recorded. */
export async function recordCompletion(tx: Tx, o: OrderRow, codMinor: number, by: Actor) {
  if (!o.driverId) throw invalid("The order has no driver");
  if (codMinor > 0) await tx.insert(s.codCollections).values({ id: uid("cod"), orderId: o.id, driverId: o.driverId, merchantId: o.merchantId, amountMinor: codMinor, currency: o.currency });
  await postTransaction(tx, { kind: codMinor > 0 || o.status === "out_for_delivery" ? "delivery" : "return", currency: o.currency, orderId: o.id, key: `complete:${o.id}`, by: by.userId, memo: o.code, entries: deliveryEntries({ merchantId: o.merchantId, driverId: o.driverId, codMinor, priceMinor: o.priceMinor, taxMinor: o.taxMinor, driverPayoutMinor: o.driverPayoutMinor }) });
}

/** A driver hands over cash for specific collections. All or nothing. */
export async function depositCash(actor: Actor, driverId: string, collectionIds: string[], countedMinor: number) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const rows = await tx.select().from(s.codCollections).where(and(eq(s.codCollections.driverId, driverId), inArray(s.codCollections.id, collectionIds))).for("update");
    if (!rows.length || rows.length !== new Set(collectionIds).size) throw notFound("Collection");
    if (rows.some((r) => r.status !== "held")) throw conflict("already_deposited", "Some of this cash was already deposited");
    const currency = rows[0]!.currency, total = rows.reduce((a, r) => a + r.amountMinor, 0);
    if (total !== countedMinor) throw invalid("The counted cash does not match the selected collections", { countedMinor: `Expected ${total}` });
    const now = new Date();
    await tx.update(s.codCollections).set({ status: "deposited", depositedAt: now }).where(inArray(s.codCollections.id, rows.map((r) => r.id)));
    const txId = await postTransaction(tx, { kind: "deposit", currency, entries: depositEntries(driverId, total), key: `deposit:${uid("dep")}`, by: actor.userId }); // the row locks above already stop the same cash being deposited twice
    await audit(tx, actor, "cash.deposit", "driver", driverId, null, { total, currency, count: rows.length, transactionId: txId, collectionIds: rows.map((r) => r.id) });
    return { transactionId: txId, amountMinor: total, currency };
  });
}

type Due = { partyId: string; currency: Currency; amountMinor: number };
export async function payoutsDue(party: "merchant" | "driver"): Promise<(Due & { name: string; waitingMinor: number })[]> {
  const db = await getDb();
  const kind: AccountKind = party === "merchant" ? "merchant_payable" : "driver_payable";
  const rows = await db.select({ ownerId: s.ledgerAccounts.ownerId, currency: s.ledgerAccounts.currency, v: sql<string>`sum(${s.ledgerEntries.amountMinor})` }).from(s.ledgerEntries).innerJoin(s.ledgerAccounts, eq(s.ledgerAccounts.id, s.ledgerEntries.accountId)).where(eq(s.ledgerAccounts.kind, kind)).groupBy(s.ledgerAccounts.ownerId, s.ledgerAccounts.currency);
  const ids = rows.map((r) => r.ownerId); if (!ids.length) return [];
  const names = new Map((party === "merchant" ? await db.select({ id: s.merchants.id, name: s.merchants.name }).from(s.merchants).where(inArray(s.merchants.id, ids)) : await db.select({ id: s.drivers.id, name: s.users.name }).from(s.drivers).innerJoin(s.users, eq(s.users.id, s.drivers.userId)).where(inArray(s.drivers.id, ids))).map((r) => [r.id, r.name]));
  const pending = await db.select({ id: s.payouts.partyId, currency: s.payouts.currency, v: sql<string>`sum(${s.payouts.amountMinor})` }).from(s.payouts).where(and(eq(s.payouts.party, party), eq(s.payouts.status, "pending"))).groupBy(s.payouts.partyId, s.payouts.currency);
  const waiting = party === "merchant" ? await db.select({ id: s.codCollections.merchantId, currency: s.codCollections.currency, v: sql<string>`sum(${s.codCollections.amountMinor})` }).from(s.codCollections).where(eq(s.codCollections.status, "held")).groupBy(s.codCollections.merchantId, s.codCollections.currency) : [];
  return rows.map((r) => {
    const w = Number(waiting.find((x) => x.id === r.ownerId && x.currency === r.currency)?.v ?? 0), p = Number(pending.find((x) => x.id === r.ownerId && x.currency === r.currency)?.v ?? 0);
    return { partyId: r.ownerId, name: names.get(r.ownerId) ?? "—", currency: r.currency, waitingMinor: w, amountMinor: Math.max(0, -Number(r.v) - w - p) };
  }).filter((r) => r.amountMinor > 0 || r.waitingMinor > 0).sort((a, b) => b.amountMinor - a.amountMinor);
}
export async function createPayout(actor: Actor, party: "merchant" | "driver", partyId: string) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    // Lock the party row so two finance users cannot pay the same balance twice.
    if (party === "merchant") await tx.select({ id: s.merchants.id }).from(s.merchants).where(eq(s.merchants.id, partyId)).for("update");
    else await tx.select({ id: s.drivers.id }).from(s.drivers).where(eq(s.drivers.id, partyId)).for("update");
    const [country] = party === "merchant" ? await tx.select({ c: s.countries.currency }).from(s.merchants).innerJoin(s.countries, eq(s.countries.code, s.merchants.countryCode)).where(eq(s.merchants.id, partyId)) : await tx.select({ c: s.countries.currency }).from(s.drivers).innerJoin(s.countries, eq(s.countries.code, s.drivers.countryCode)).where(eq(s.drivers.id, partyId));
    if (!country) throw notFound("Payee");
    const currency = country.c;
    const owed = -(await balance(tx, party === "merchant" ? "merchant_payable" : "driver_payable", partyId, currency));
    const [w] = party === "merchant" ? await tx.select({ v: sql<string>`coalesce(sum(${s.codCollections.amountMinor}),0)` }).from(s.codCollections).where(and(eq(s.codCollections.merchantId, partyId), eq(s.codCollections.status, "held"))) : [{ v: "0" }];
    const [p] = await tx.select({ v: sql<string>`coalesce(sum(${s.payouts.amountMinor}),0)` }).from(s.payouts).where(and(eq(s.payouts.party, party), eq(s.payouts.partyId, partyId), eq(s.payouts.status, "pending")));
    const amountMinor = owed - Number(w!.v) - Number(p!.v);
    if (amountMinor <= 0) throw conflict("nothing_due", "There is nothing ready to pay out");
    const cods = party === "merchant" ? await tx.select().from(s.codCollections).where(and(eq(s.codCollections.merchantId, partyId), eq(s.codCollections.status, "deposited"))) : [];
    const codMinor = cods.reduce((a, c) => a + c.amountMinor, 0);
    const [row] = await tx.insert(s.payouts).values({ id: uid("pay"), party, partyId, currency, amountMinor, createdBy: actor.userId, statement: { orderIds: cods.map((c) => c.orderId), codMinor, feesMinor: Math.max(0, codMinor - amountMinor) } }).returning();
    await audit(tx, actor, "payout.create", "payout", row!.id, null, row);
    return row!;
  });
}
/** Kept with the payout, so the history still shows where money went after someone changes their account. The full number is never copied. */
const paidTo = (m: PayoutMethod | null | undefined) => (m ? [m.bankName, m.kind === "bank" ? `${m.iban.slice(0, 4)}••••${m.iban.slice(-4)}` : `${m.phone.slice(0, 3)}••••${m.phone.slice(-3)}`].filter(Boolean).join(" · ") : undefined);
export async function markPayoutPaid(actor: Actor, payoutId: string, reference: string) {
  const db = await getDb();
  const row = await db.transaction(async (tx) => {
    const [p] = await tx.select().from(s.payouts).where(eq(s.payouts.id, payoutId)).for("update");
    if (!p) throw notFound("Payout");
    if (p.status !== "pending") throw conflict("payout_closed", "This payout is already closed");
    await postTransaction(tx, { kind: "payout", currency: p.currency, entries: payoutEntries(p.party, p.partyId, p.amountMinor), key: `payout:${p.id}`, payoutId: p.id, by: actor.userId, memo: reference });
    if (p.statement.orderIds.length) await tx.update(s.codCollections).set({ status: "settled", settledAt: new Date() }).where(and(inArray(s.codCollections.orderId, p.statement.orderIds), eq(s.codCollections.status, "deposited")));
    const who = p.party === "merchant" ? s.merchants : s.drivers, [to] = await tx.select({ method: who.payoutMethod }).from(who).where(eq(who.id, p.partyId));
    const [u] = await tx.update(s.payouts).set({ status: "paid", paidAt: new Date(), reference, statement: { ...p.statement, paidTo: paidTo(to?.method) } }).where(eq(s.payouts.id, p.id)).returning();
    await audit(tx, actor, "payout.paid", "payout", p.id, p, u);
    return u!;
  });
  const users = row.party === "merchant" ? await merchantUserIds(row.partyId) : (await db.select({ id: s.drivers.userId }).from(s.drivers).where(eq(s.drivers.id, row.partyId))).map((r) => r.id);
  await notifyUsers(users, { kind: "payout", ar: ["تم تحويل مستحقاتك", `المرجع: ${reference}`], en: ["Your payout was sent", `Reference: ${reference}`] });
  if (row.party === "merchant") await queueWebhook(row.partyId, "payout.paid", { payoutId: row.id, amountMinor: row.amountMinor, currency: row.currency, reference });
  return row;
}
/** The ledger mirrors a movement; the cash records it moved must go back too, or the same money would be counted in two places. */
async function undoCash(tx: Tx, t: typeof s.ledgerTransactions.$inferSelect) {
  if (t.kind === "deposit") {
    const [log] = await tx.select({ after: s.auditLogs.after }).from(s.auditLogs).where(and(eq(s.auditLogs.action, "cash.deposit"), sql`${s.auditLogs.after}->>'transactionId' = ${t.id}`));
    // Deposits recorded before the audit entry listed its parcels carry them in the key.
    const ids = (log?.after as { collectionIds?: string[] } | undefined)?.collectionIds ?? t.idempotencyKey.replace(/^deposit:/, "").split(",");
    const rows = await tx.select().from(s.codCollections).where(inArray(s.codCollections.id, ids)).for("update");
    if (rows.some((r) => r.status === "settled")) throw conflict("already_settled", "The merchant was already paid from this cash. Reverse that payout first.");
    await tx.update(s.codCollections).set({ status: "held", depositedAt: null }).where(inArray(s.codCollections.id, ids));
  }
  if (t.kind === "payout" && t.payoutId) {
    const [p] = await tx.update(s.payouts).set({ status: "failed" }).where(eq(s.payouts.id, t.payoutId)).returning();
    if (p?.statement.orderIds.length) await tx.update(s.codCollections).set({ status: "deposited", settledAt: null }).where(and(inArray(s.codCollections.orderId, p.statement.orderIds), eq(s.codCollections.status, "settled")));
  }
  if (t.kind === "delivery" && t.orderId) {
    const [c] = await tx.select().from(s.codCollections).where(eq(s.codCollections.orderId, t.orderId)).for("update");
    if (c && c.status !== "held") throw conflict("cash_moved", "The cash of this parcel was already handed over. Reverse that deposit first.");
    if (c) await tx.delete(s.codCollections).where(eq(s.codCollections.id, c.id));
  }
}
export async function reverseTransaction(actor: Actor, txId: string, memo: string) {
  const db = await getDb();
  return db.transaction(async (tx) => {
    const [orig] = await tx.select().from(s.ledgerTransactions).where(eq(s.ledgerTransactions.id, txId)).for("update");
    if (!orig) throw notFound("Transaction");
    if (orig.reversesId) throw invalid("A reversal cannot be reversed");
    await undoCash(tx, orig);
    const rows = await tx.select({ e: s.ledgerEntries, a: s.ledgerAccounts }).from(s.ledgerEntries).innerJoin(s.ledgerAccounts, eq(s.ledgerAccounts.id, s.ledgerEntries.accountId)).where(eq(s.ledgerEntries.transactionId, txId));
    const id = await postTransaction(tx, { kind: "reversal", currency: rows[0]!.e.currency, entries: reversalEntries(rows.map((r) => ({ account: r.a.kind, ownerId: r.a.ownerId || null, amountMinor: r.e.amountMinor }))), key: `reverse:${txId}`, reversesId: txId, orderId: orig.orderId ?? undefined, memo, by: actor.userId });
    await audit(tx, actor, "ledger.reverse", "ledger_transaction", txId, null, { reversal: id, memo });
    return { id };
  });
}
/** One invoice per merchant per calendar month (UTC), built from completed orders. */
export async function generateInvoices(actor: Actor, year: number, month: number) {
  const db = await getDb();
  const start = new Date(Date.UTC(year, month - 1, 1)), end = new Date(Date.UTC(year, month, 1));
  const rows = await db.select({ merchantId: s.orders.merchantId, currency: s.orders.currency, price: sql<string>`sum(${s.orders.priceMinor})`, tax: sql<string>`sum(${s.orders.taxMinor})`, n: sql<string>`count(*)` }).from(s.orders).where(and(inArray(s.orders.status, ["delivered", "returned"]), gte(s.orders.deliveredAt, start), lt(s.orders.deliveredAt, end))).groupBy(s.orders.merchantId, s.orders.currency).orderBy(asc(s.orders.merchantId));
  let created = 0;
  for (const r of rows) {
    const [i] = await db.insert(s.invoices).values({ id: uid("inv"), number: `INV-${year}${String(month).padStart(2, "0")}-${r.merchantId.slice(-6).toUpperCase()}`, merchantId: r.merchantId, currency: r.currency, periodStart: start, periodEnd: end, subtotalMinor: Number(r.price) - Number(r.tax), taxMinor: Number(r.tax), totalMinor: Number(r.price), orderCount: Number(r.n) }).onConflictDoNothing().returning();
    if (i) created++;
  }
  await audit(db, actor, "invoices.generate", "invoice", null, null, { year, month, created });
  return { created, merchants: rows.length };
}
export async function merchantWallet(merchantId: string, currency: Currency) {
  const db = await getDb();
  const net = -(await balance(db, "merchant_payable", merchantId, currency));
  const [held] = await db.select({ v: sql<string>`coalesce(sum(${s.codCollections.amountMinor}),0)` }).from(s.codCollections).where(and(eq(s.codCollections.merchantId, merchantId), eq(s.codCollections.status, "held")));
  const list = await db.select().from(s.payouts).where(and(eq(s.payouts.party, "merchant"), eq(s.payouts.partyId, merchantId))).orderBy(desc(s.payouts.createdAt)).limit(50);
  const pending = list.filter((p) => p.status === "pending").reduce((a, p) => a + p.amountMinor, 0);
  return { currency, netMinor: net, withDriversMinor: Number(held!.v), pendingPayoutMinor: pending, readyMinor: Math.max(0, net - Number(held!.v) - pending), payouts: list };
}
/** Statement lines for any owner, newest first. */
export async function accountLines(kind: AccountKind, ownerId: string, limit = 60) {
  const db = await getDb();
  return db.select({ id: s.ledgerEntries.id, amountMinor: s.ledgerEntries.amountMinor, currency: s.ledgerEntries.currency, at: s.ledgerEntries.createdAt, kind: s.ledgerTransactions.kind, memo: s.ledgerTransactions.memo, orderId: s.ledgerTransactions.orderId }).from(s.ledgerEntries).innerJoin(s.ledgerAccounts, eq(s.ledgerAccounts.id, s.ledgerEntries.accountId)).innerJoin(s.ledgerTransactions, eq(s.ledgerTransactions.id, s.ledgerEntries.transactionId)).where(and(eq(s.ledgerAccounts.kind, kind), eq(s.ledgerAccounts.ownerId, ownerId))).orderBy(desc(s.ledgerEntries.createdAt)).limit(limit);
}
