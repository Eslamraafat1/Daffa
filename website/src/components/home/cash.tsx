import { pick, type L } from "@/lib/cn";
import type { Quote } from "@/contract/schemas";
import { formatMoney } from "@/contract/money";
import { deliveryEntries, depositEntries, payoutEntries, type Entry } from "@/engines/ledger";
import { Icon, type IconName } from "../ui/icons";
import { Fx } from "./fx";
const WHO: { i: IconName; t: L; c: string }[] = [{ i: "user", t: { ar: "المستلم", en: "Recipient" }, c: "bg-surface text-ink" }, { i: "car", t: { ar: "السائق", en: "Driver" }, c: "bg-yellow text-on-copy" }, { i: "ledger", t: { ar: "دفّة", en: "Daffa" }, c: "bg-[#2536D9] text-white" }, { i: "store", t: { ar: "التاجر", en: "Merchant" }, c: "bg-pink text-on-copy" }];
const ACC: Record<Entry["account"], L> = { driver_cash: { ar: "نقد مع السائق", en: "Cash with driver" }, merchant_payable: { ar: "مستحق للتاجر", en: "Owed to merchant" }, driver_payable: { ar: "مستحق للسائق", en: "Owed to driver" }, daffa_cash: { ar: "خزينة دفّة", en: "Daffa's till" }, revenue: { ar: "إيراد الشحن", en: "Shipping revenue" }, driver_cost: { ar: "أجر السائق", en: "Driver's pay" }, tax_payable: { ar: "ضريبة مستحقة", en: "Tax due" } };
/* 12 ─ Follow the cash. The rows are produced by the ledger engine itself, so what the visitor reads is what the books would say. */
export function Cash({ l, q, cod }: { l: string; q: Quote; cod: number }) {
  const ar = l === "ar", net = cod - q.priceMinor, m = (v: number) => formatMoney(Math.abs(v), q.currency, ar ? "ar" : "en", { symbol: false, fixed: true });
  const slips: { t: L; b: L; e: Entry[] }[] = [
    { t: { ar: "الباب", en: "At the door" }, b: { ar: "يدفع المستلم، فيُسجَّل المبلغ على السائق في اللحظة نفسها.", en: "The recipient pays and the amount is booked to the driver that same second." }, e: deliveryEntries({ merchantId: "m", driverId: "d", codMinor: cod, priceMinor: q.priceMinor, taxMinor: q.taxMinor, driverPayoutMinor: q.driverPayoutMinor }) },
    { t: { ar: "التوريد", en: "Handed in" }, b: { ar: "يورّد السائق ما معه، فيعود رصيده النقدي إلى صفر.", en: "The driver hands it over and their cash balance goes back to zero." }, e: depositEntries("d", cod) },
    { t: { ar: "التحويل", en: "Paid out" }, b: { ar: `يصل التاجر ${m(net)} بعد خصم الشحن، وتُقفل الحركة.`, en: `The merchant receives ${m(net)} after shipping, and the entry closes.` }, e: payoutEntries("merchant", "m", net) },
  ];
  return (
    <Fx name="cash" id="cash" className="bg-sunk pb-40 pt-[clamp(5rem,10vw,9rem)]" label={ar ? "رحلة الدفع عند الاستلام" : "How cash on delivery travels"}>
      <div className="wrap">
        <div className="flex flex-wrap items-end justify-between gap-6"><h2 className="display display-2 max-w-[14ch]">{ar ? "اتبع الألف جنيه" : "Follow one thousand pounds"}</h2><button type="button" data-replay className="btn btn-line still:hidden"><Icon name="back" className="size-5" />{ar ? "أعد الرحلة" : "Run it again"}</button></div>
        <div data-track className="relative mt-[clamp(3rem,7vw,6rem)] hidden h-40 md:block" aria-hidden>
          <svg viewBox="0 0 1200 160" className="absolute inset-0 size-full overflow-visible rtl:-scale-x-100" preserveAspectRatio="none"><path d="M75 80C190 -36 310 -36 425 80S660 196 775 80 1010 -36 1125 80" fill="none" stroke="var(--line)" strokeWidth="3" strokeDasharray="2 12" strokeLinecap="round" vectorEffect="non-scaling-stroke" /><path data-flow d="M75 80C190 -36 310 -36 425 80S660 196 775 80 1010 -36 1125 80" fill="none" stroke="var(--carbon)" strokeWidth="5" vectorEffect="non-scaling-stroke" /></svg>
          {WHO.map((w, i) => <span key={i} data-node className={`absolute top-1/2 grid size-[5.5rem] -translate-y-1/2 place-items-center rounded-[3px] ${w.c} shadow-[0_14px_30px_-18px_rgb(17_21_58/.6)]`} style={{ insetInlineStart: `calc(${[6.25, 35.42, 64.58, 93.75][i]}% - 2.75rem)` }}><Icon name={w.i} className="size-10" /><b className="absolute top-full mt-2 whitespace-nowrap text-ink">{pick(l, w.t)}</b></span>)}
          <span data-bill className="print absolute left-0 top-0 z-10 -ml-14 -mt-7 grid h-14 w-28 place-items-center border-2 border-[#11153A] bg-[#CFF0DC] text-3xl font-semibold text-[#11153A] still:hidden" dir="ltr">1,000</span>
        </div>
        <ol className="mt-14 grid gap-6 md:mt-24 md:grid-cols-3 md:gap-0 md:px-[6%]">
          {slips.map((s, i) => (
            <li key={i} data-slip className={`relative flex flex-col bg-surface p-6 md:px-7 ${i ? "md:border-s-2 md:border-dashed md:border-line" : ""}`}>
              <h3 className="font-display text-2xl font-bold">{pick(l, s.t)}</h3><p className="mt-1.5 text-muted md:min-h-[4.8em]">{pick(l, s.b)}</p>
              <table className="mt-4 w-full"><caption className="sr-only">{pick(l, s.t)}</caption><thead className="text-sm text-muted"><tr><th scope="col" className="pb-1 text-start font-normal">{ar ? "الحساب" : "Account"}</th><th scope="col" className="pb-1 text-end font-normal">{ar ? "المبلغ" : "Amount"}</th></tr></thead>
                <tbody>{s.e.map((e) => <tr key={e.account} data-row className="border-t border-line"><td className="py-1.5">{pick(l, ACC[e.account])}</td><td className="py-1.5 text-end text-lg font-semibold tabular-nums"><bdi dir="ltr" data-num={Math.abs(e.amountMinor)}>{e.amountMinor > 0 ? "+" : "−"}{m(e.amountMinor)}</bdi></td></tr>)}</tbody>
              </table>
              <p className="mt-auto flex items-baseline justify-between border-t-2 border-ink pt-3 font-semibold">{ar ? "المجموع" : "Balance"}<span data-zero className="print text-4xl text-ok" dir="ltr">0.00</span></p>
            </li>))}
        </ol>
        <p className="mt-6 text-sm text-muted md:px-[6%]">{ar ? "محاكاة لطلب داخل القاهرة بتحصيل 1,000 ج.م، بقيود محرّك الحسابات نفسه." : "Simulation of a Cairo order collecting EGP 1,000, using the same ledger engine that runs the books."}</p>
      </div>
    </Fx>
  );
}
