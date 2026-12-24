import "server-only";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { normalizeIban, normalizePhone, payoutMethodInput, type PayoutMethod, type PayoutMethodDTO } from "@/contract";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { forbidden, invalid, notFound } from "../util";
import { audit, notifyUsers, type Actor } from "../services/core";
import { route } from "./router";

type Party = "merchant" | "driver";
const mask = (m: PayoutMethod): PayoutMethod => (m.kind === "bank" ? { ...m, iban: `${m.iban.slice(0, 4)}••••${m.iban.slice(-4)}` } : { ...m, phone: `${m.phone.slice(0, 3)}••••${m.phone.slice(-3)}` });
/** Dispatchers and store staff see that a destination exists, not the account number. */
export const seenBy = (a: Actor, m: PayoutMethod | null) => (m && a.role !== "finance" && a.role !== "admin" ? mask(m) : m);
async function load(party: Party, id: string) {
  const db = await getDb(), t = party === "merchant" ? s.merchants : s.drivers, [r] = await db.select({ method: t.payoutMethod, country: t.countryCode }).from(t).where(eq(t.id, id));
  if (!r) throw notFound(party === "merchant" ? "Merchant" : "Driver"); return r;
}
function mine(a: Actor): { party: Party; id: string; own: boolean } {
  if (a.driverId) return { party: "driver", id: a.driverId, own: true };
  if (a.merchantId) return { party: "merchant", id: a.merchantId, own: a.role === "merchant_owner" };
  throw forbidden("This needs a merchant or driver account");
}
route({ method: "GET", path: "/me/payout-method", tag: "Account", summary: "Where my payouts go", access: "user" }, async ({ actor }): Promise<PayoutMethodDTO> => { const me = mine(actor), { method } = await load(me.party, me.id); return { method: me.own ? method : seenBy(actor, method), masked: !me.own, canEdit: me.own }; });
route({ method: "PUT", path: "/me/payout-method", tag: "Account", summary: "Set the bank account or wallet that receives my payouts", access: "user", body: payoutMethodInput, rate: [10, 3600] }, async ({ actor, body }): Promise<PayoutMethodDTO> => {
  const me = mine(actor); if (!me.own) throw forbidden("Only the account owner can do this");
  const { method: before, country } = await load(me.party, me.id), phone = body.kind === "wallet" ? normalizePhone(body.phone, country) : null;
  if (body.kind === "wallet" && !phone) throw invalid("The phone number is not valid", { phone: "invalid" });
  const method: PayoutMethod = body.kind === "bank" ? { ...body, iban: normalizeIban(body.iban)! } : { ...body, bankName: body.bankName || null, phone: phone! }, t = me.party === "merchant" ? s.merchants : s.drivers;
  await (await getDb()).transaction(async (tx) => { await tx.update(t).set({ payoutMethod: method }).where(eq(t.id, me.id)); await audit(tx, actor, "payout_method.update", me.party, me.id, before && mask(before), mask(method)); });
  // If somebody else is in the account, its owner should hear about this at once.
  await notifyUsers([actor.userId!], { kind: "payout_method", ar: ["تغيّرت وجهة مستحقاتك", "إذا لم تغيّرها أنت، غيّر كلمة المرور وراسل الدعم الآن."], en: ["Your payout destination changed", "If this wasn't you, change your password and contact support now."] });
  return { method, masked: false, canEdit: true };
});
route({ method: "GET", path: "/ops/payout-method", tag: "Finance", summary: "Where a merchant's or driver's payouts go; masked for dispatchers", access: "ops", query: z.object({ party: z.enum(["merchant", "driver"]), partyId: z.string().max(64) }) }, async ({ actor, query }): Promise<PayoutMethodDTO> => ({ method: seenBy(actor, (await load(query.party, query.partyId)).method), masked: actor.role === "dispatcher", canEdit: false }));
