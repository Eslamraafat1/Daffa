import { and, asc, eq, gte, inArray, lt } from "drizzle-orm";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { brand, isSet } from "@/config/brand";
import { Mark } from "@/components/brand/logo";
import { fmtDate, money, phone } from "@/components/portal/format";
import { PrintBar } from "@/components/portal/print-bar";
import { currentMe } from "@/components/portal/session";
import { getDb } from "@/server/db/client";
import * as s from "@/server/db/schema";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Invoice" : "فاتورة" }; }
/** The invoice with every parcel behind its total, in the page language. */
export default async function Page({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: l, id } = await params; setRequestLocale(l); const me = (await currentMe())!, merchantId = me.actor.merchantId!, db = await getDb(), t = (ar: string, en: string) => (l === "en" ? en : ar);
  const [v] = await db.select({ i: s.invoices, m: s.merchants, taxBps: s.countries.taxBps }).from(s.invoices).innerJoin(s.merchants, eq(s.merchants.id, s.invoices.merchantId)).innerJoin(s.countries, eq(s.countries.code, s.merchants.countryCode)).where(and(eq(s.invoices.id, id), eq(s.invoices.merchantId, merchantId))); if (!v) notFound();
  const { i, m } = v, rows = await db.select({ code: s.orders.code, status: s.orders.status, at: s.orders.deliveredAt, to: s.orders.recipientName, price: s.orders.priceMinor, tax: s.orders.taxMinor }).from(s.orders).where(and(eq(s.orders.merchantId, merchantId), inArray(s.orders.status, ["delivered", "returned"]), gte(s.orders.deliveredAt, i.periodStart), lt(s.orders.deliveredAt, i.periodEnd))).orderBy(asc(s.orders.deliveredAt));
  const M = (n: number) => <bdi dir="ltr" className="whitespace-nowrap tabular-nums">{money(n, i.currency, l, { symbol: false, fixed: true })}</bdi>;
  return (
    <>
      <style>{"@page{size:A4;margin:14mm}@media print{.inv{box-shadow:none!important;padding:0!important;max-width:none!important}.inv thead{display:table-header-group}.inv tr{break-inside:avoid}}"}</style>
      <PrintBar title={i.number} label={t("اطبع أو احفظ PDF", "Print or save as PDF")} />
      <main className="p-4 sm:p-8 print:p-0"><article className="inv mx-auto max-w-[860px] bg-white p-6 shadow-xl sm:p-12">
        <div className="flex flex-wrap items-start justify-between gap-6 border-b-[3px] border-[#11153A] pb-6"><div className="flex items-center gap-3"><Mark className="size-11 text-[#2536D9]" /><div><div className="font-display text-2xl font-extrabold leading-relaxed">{brand.name[l === "en" ? "en" : "ar"]}</div>{isSet(brand.legal.entity) && <div>{brand.legal.entity}</div>}{isSet(brand.legal.taxId) && <div>{t("الرقم الضريبي", "Tax ID")} <bdi dir="ltr">{brand.legal.taxId}</bdi></div>}</div></div><div className="text-end"><h2 className="font-display text-2xl font-extrabold leading-relaxed">{t("فاتورة", "Invoice")}</h2><bdi dir="ltr" className="print text-2xl">{i.number}</bdi></div></div>
        <div className="grid gap-6 py-6 sm:grid-cols-2"><div><div className="text-[#565B82]">{t("إلى", "Billed to")}</div><div className="text-lg font-semibold">{m.name}</div>{m.phone && <bdi dir="ltr">{phone(m.phone)}</bdi>}</div><div className="sm:text-end"><div className="text-[#565B82]">{t("الفترة", "Period")}</div><div className="text-lg font-semibold">{fmtDate(i.periodStart, l, "month", m.countryCode, "UTC")}</div><div>{t("صدرت في", "Issued")} {fmtDate(i.createdAt, l, "date", m.countryCode)}</div></div></div>
        <table className="w-full border-collapse text-[.95rem]"><thead><tr className="border-b-2 border-[#11153A] text-start">{[t("التاريخ", "Date"), t("الشحنة", "Order"), t("المستلم", "Recipient"), t("قبل الضريبة", "Before tax"), t("الضريبة", "Tax")].map((h, k) => <th key={h} scope="col" className={`py-2 pe-3 font-semibold ${k > 2 ? "text-end" : "text-start"} ${k === 2 ? "max-sm:hidden" : ""}`}>{h}</th>)}</tr></thead><tbody>{rows.map((r) => <tr key={r.code} className="border-b border-[#C9CEE3]"><td className="whitespace-nowrap py-1.5 pe-3">{r.at && fmtDate(r.at, l, "day", m.countryCode)}</td><td className="pe-3"><bdi dir="ltr" className="print text-lg">{r.code}</bdi>{r.status === "returned" && <span className="ms-2 text-[#565B82]">{t("مرتجع", "returned")}</span>}</td><td className="pe-3 max-sm:hidden"><bdi>{r.to}</bdi></td><td className="pe-3 text-end">{M(r.price - r.tax)}</td><td className="pe-3 text-end">{M(r.tax)}</td></tr>)}</tbody></table>
        <dl className="ms-auto mt-6 w-full max-w-xs space-y-1.5"><div className="flex justify-between"><dt>{t("المجموع قبل الضريبة", "Subtotal")}</dt><dd>{M(i.subtotalMinor)}</dd></div><div className="flex justify-between"><dt>{t("الضريبة", "Tax")}</dt><dd>{M(i.taxMinor)}</dd></div><div className="flex justify-between border-t-[3px] border-[#11153A] pt-2 text-xl font-bold"><dt>{t("الإجمالي", "Total")}</dt><dd>{money(i.totalMinor, i.currency, l, { fixed: true })}</dd></div></dl>
        <p className="mt-8 text-[.93rem] text-[#565B82]">{t("خُصمت هذه المبالغ من رصيد تحصيلك أو أضيفت إلى حسابك عند تسليم كل شحنة.", "These amounts were taken from your collected cash, or added to your account, as each parcel was completed.")}</p>
      </article></main>
    </>
  );
}
