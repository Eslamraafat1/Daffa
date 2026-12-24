"use client";
import { useCallback, useState } from "react";
import { CURRENCY_CODES, LEDGER_TX_KINDS, type Currency } from "@/contract";
import { api, newKey, useAct, useApiPages } from "@/lib/api";
import { cn, type L } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Btn, Empty, ErrorState, fmtDate, Loading, Mark, Modal, Money, PageHead, Panel, Pick, Search, toast, useFilters, useL } from "../portal";
import { cleanName, COUNTRIES, countryOf, Sep, SEP } from "./common";
import type { LedgerPage, LedgerTx } from "./types";

const KINDS: Record<string, L> = { delivery: { ar: "تسليم شحنة", en: "Delivery" }, return: { ar: "مرتجع", en: "Return" }, deposit: { ar: "إيداع نقد", en: "Cash deposit" }, payout: { ar: "تحويل بنكي", en: "Bank payout" }, topup: { ar: "سداد من تاجر", en: "Merchant payment" }, reversal: { ar: "قيد عكسي", en: "Reversal" } };
/** Each account in the words finance says aloud. Credit accounts are shown positive when Daffa owes or earned. */
const ACCOUNTS: Record<string, L & { credit?: boolean }> = {
  driver_cash: { ar: "نقد مع السائقين", en: "Cash with drivers" }, daffa_cash: { ar: "الخزنة والبنك", en: "Safe and bank" }, merchant_payable: { ar: "مستحق للتجّار", en: "Owed to merchants", credit: true }, driver_payable: { ar: "مستحق للسائقين", en: "Owed to drivers", credit: true }, tax_payable: { ar: "ضريبة مستحقة", en: "Tax owed", credit: true }, revenue: { ar: "إيراد الشحن", en: "Shipping revenue", credit: true }, driver_cost: { ar: "أجور السائقين", en: "Drivers' pay" },
};
const PATHS = ["/ops/ledger", "/ops/cod", "/ops/payouts", "/ops/drivers", "/ops/merchants", "/ops/board"];

/** Append-only. A wrong entry stays readable and gets its mirror image beside it. */
export function Ledger() {
  const { t } = useL(), [f, setF] = useFilters(["currency", "kind", "q"] as const), cur = (CURRENCY_CODES.includes(f.currency as Currency) ? f.currency : "EGP") as Currency, q = useApiPages<LedgerTx>("/ops/ledger", { currency: cur, kind: f.kind, q: f.q }), first = q.data?.pages[0] as LedgerPage | undefined, rows = q.data?.pages.flatMap((p) => p.items), [undo, setUndo] = useState<LedgerTx | null>(null), onQ = useCallback((v: string) => setF({ q: v }), [setF]);
  const total = (k: string) => (first?.totals.find((x) => x.kind === k && x.currency === cur)?.amountMinor ?? 0) * (ACCOUNTS[k]!.credit ? -1 : 1);
  return (
    <>
      <PageHead title={t({ ar: "دفتر القيود", en: "Ledger" })} lead={t({ ar: "كل حركة مال بطرفيها المدين والدائن. لا يُعدَّل قيد ولا يُحذف؛ الخطأ يُصحَّح بقيد عكسي.", en: "Every movement of money, with both sides. Entries are never edited or deleted; a mistake is corrected with a reversal." })} />
      <div className="mb-6 bg-surface"><div className="flex flex-wrap items-center gap-3 border-b-2 border-ink px-5 py-3"><h2 className="font-semibold">{t({ ar: "أرصدة الحسابات", en: "Account balances" })}</h2><div className="ms-auto"><Pick label={t({ ar: "العملة", en: "Currency" })} value={cur} onChange={(v) => setF({ currency: v || "EGP" })} options={CURRENCY_CODES.map((c) => ({ value: c, label: `${t(COUNTRIES[countryOf(c)]!)}${t(SEP)}${c}` }))} /></div></div>
        <dl className="grid gap-x-10 px-5 py-3 sm:grid-cols-2 xl:grid-cols-4">{Object.keys(ACCOUNTS).map((k) => <div key={k} className="flex min-h-11 items-center justify-between gap-3 border-b border-dotted border-line"><dt className="text-muted">{t(ACCOUNTS[k]!)}</dt><dd className="font-semibold">{first ? <Money minor={total(k)} currency={cur} /> : <span className="skeleton block h-5 w-20" />}</dd></div>)}</dl></div>
      <Panel flush>
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-3"><Search value={f.q} onChange={onQ} label={t({ ar: "تاجر أو سائق أو كود أو مرجع", en: "Merchant, driver, code or reference" })} className="w-full sm:w-80" /><Pick label={t({ ar: "كل الحركات", en: "Any movement" })} value={f.kind} onChange={(kind) => setF({ kind })} options={LEDGER_TX_KINDS.map((k) => ({ value: k, label: t(KINDS[k]!) }))} /></div>
        {q.error && !rows ? <ErrorState error={q.error} retry={() => void q.refetch()} /> : !rows ? <Loading rows={8} /> : !rows.length ? <Empty icon="ledger" title={t({ ar: "لا قيود بهذه التصفية", en: "No entries match" })} body={t({ ar: "أول شحنة تُسلَّم تكتب أول قيد.", en: "The first delivery writes the first entry." })} /> : <ol>{rows.map((x) => <Entry key={x.id} x={x} undo={() => setUndo(x)} />)}</ol>}
        {q.hasNextPage && <div className="p-4"><Btn busy={q.isFetchingNextPage} onClick={() => void q.fetchNextPage()}>{t({ ar: "أقدم", en: "Older" })}</Btn></div>}
      </Panel>
      {undo && <Reverse x={undo} onClose={() => setUndo(null)} />}
    </>
  );
}
function Lines({ x, flip }: { x: Pick<LedgerTx, "entries">; flip?: boolean }) {
  const { t } = useL();
  return <table className="w-full border-collapse text-[.97rem]"><thead className="sr-only"><tr><th>{t({ ar: "الحساب", en: "Account" })}</th><th>{t({ ar: "مدين", en: "Debit" })}</th><th>{t({ ar: "دائن", en: "Credit" })}</th></tr></thead><tbody>{[...x.entries].map((e) => ({ ...e, amountMinor: flip ? -e.amountMinor : e.amountMinor })).sort((a, b) => b.amountMinor - a.amountMinor).map((e, i) => <tr key={i}><td className="py-1 pe-3">{ACCOUNTS[e.kind] ? t(ACCOUNTS[e.kind]!) : e.kind}{e.owner && <span className="text-muted"><Sep />{e.ownerId ? <Link className="hover:text-carbon hover:underline" href={`/ops/${e.kind === "merchant_payable" ? "merchants" : "drivers"}/${e.ownerId}`}>{cleanName(e.owner)}</Link> : cleanName(e.owner)}</span>}</td>{[e.amountMinor > 0, e.amountMinor < 0].map((on, k) => <td key={k} className="w-[7.5rem] py-1 text-end align-top max-sm:w-[5.6rem] max-sm:text-[.9rem]">{on ? <Money minor={Math.abs(e.amountMinor)} currency={e.currency} /> : <span className="sr-only">0</span>}</td>)}</tr>)}</tbody></table>;
}
function Entry({ x, undo }: { x: LedgerTx; undo: () => void }) {
  const { t, l } = useL(), country = countryOf(x.entries[0]?.currency ?? "EGP"), can = !x.reversed && !x.reversesId;
  return <li className="grid gap-x-8 gap-y-2 border-b border-line px-5 py-4 last:border-0 lg:grid-cols-[17rem_minmax(0,1fr)_8.5rem]"><div className={cn(x.reversed && "opacity-70")}><div className="flex items-center gap-3 font-semibold">{t(KINDS[x.kind] ?? { ar: x.kind, en: x.kind })}{x.reversed && <Mark tone="warn">{t({ ar: "عُكس", en: "Reversed" })}</Mark>}</div>{x.memo && <div dir="auto" className="w-fit max-w-full break-words">{x.orderId ? <Link href={`/ops/orders/${x.orderId}`} className="link">{x.memo}</Link> : x.memo}</div>}<div className="text-[.92rem] text-muted">{fmtDate(x.createdAt, l, "full", country)}{x.by && ` · ${cleanName(x.by)}`}</div></div><div className="min-w-0"><Lines x={x} /></div><div className="lg:text-end">{can && <Btn kind="quiet" icon="returns" className="max-lg:-ms-3" onClick={undo}>{t({ ar: "اعكسه", en: "Reverse" })}</Btn>}</div></li>;
}
function Reverse({ x, onClose }: { x: LedgerTx; onClose: () => void }) {
  const { t } = useL(), [memo, setMemo] = useState(""), [key] = useState(newKey), run = useAct<unknown, void>(() => api("POST", `/ops/ledger/${x.id}/reverse`, { body: { memo: memo.trim() }, key }), { refresh: PATHS, onDone: () => { onClose(); toast(t({ ar: "كُتب القيد العكسي", en: "Reversal posted" })); } });
  const then: Record<string, L> = { deposit: { ar: "يعود النقد إلى عهدة السائق، ويمكنك تسجيل إيداع صحيح بعدها.", en: "The cash goes back on the driver's account, so you can record the right deposit." }, payout: { ar: "يعود المبلغ مستحقًا لصاحبه، ويُعلَّم التحويل ملغى. تأكد أولًا أن البنك أعاده.", en: "The amount is owed again and the payout is marked cancelled. Make sure the bank returned it first." }, delivery: { ar: "تُلغى رسوم الشحنة وتحصيلها من الحسابات. حالة الشحنة نفسها لا تتغيّر.", en: "The parcel's fees and collection leave the accounts. Its delivery status does not change." }, return: { ar: "تُلغى رسوم المرتجع. حالة الشحنة نفسها لا تتغيّر.", en: "The return fee leaves the accounts. The parcel's status does not change." } };
  return <Modal open wide onClose={onClose} title={t({ ar: "كتابة قيد عكسي", en: "Post a reversal" })} foot={<><Btn kind="primary" busy={run.isPending} disabled={memo.trim().length < 5} onClick={() => run.mutate()}>{t({ ar: "اكتب القيد العكسي", en: "Post the reversal" })}</Btn><Btn kind="quiet" onClick={onClose}>{t({ ar: "تراجع", en: "Go back" })}</Btn></>}><p>{then[x.kind] ? t(then[x.kind]!) : t({ ar: "يبقى القيد الأصلي كما هو، ويُكتب بجانبه عكسه.", en: "The original stays as it is and its mirror image is written beside it." })}</p><div className="my-4 border-y border-line py-3"><div className="mb-1 font-medium">{t({ ar: "سيُكتب:", en: "This will be written:" })}</div><Lines x={x} flip /></div><label className="block font-medium">{t({ ar: "سبب التصحيح", en: "Reason for the correction" })}<textarea rows={2} maxLength={300} value={memo} onChange={(e) => setMemo(e.target.value)} className="field mt-1.5 font-normal" /><span className="mt-1 block text-[.92rem] font-normal text-muted">{t({ ar: "يظهر في الدفتر وفي سجل التغييرات.", en: "It appears in the ledger and the audit log." })}</span></label></Modal>;
}
