"use client";
import { useApi, type Invoice } from "@/lib/api";
import { Btn, DataTable, Empty, fmtDate, Money, PageHead, Panel, useL, useMe, type Col } from "../portal";
export function Invoices() {
  const { t, l } = useL(), c = useMe().merchant!.country, q = useApi<Invoice[]>("/merchant/invoices"), open = (i: Invoice) => window.open(`/${l}/merchant/invoices/${i.id}/print`, "_blank", "noopener");
  const cols: Col<Invoice>[] = [
    { id: "month", head: { ar: "الشهر", en: "Month" }, sort: (i) => i.periodStart, cell: (i) => <div><div className="font-semibold">{fmtDate(i.periodStart, l, "month", c, "UTC")}</div><bdi dir="ltr" className="print whitespace-nowrap text-[1.2rem] text-muted">{i.number}</bdi></div> },
    { id: "n", head: { ar: "الشحنات", en: "Orders" }, end: true, from: "sm", cell: (i) => i.orderCount }, { id: "sub", head: { ar: "قبل الضريبة", en: "Before tax" }, end: true, from: "md", cell: (i) => <Money minor={i.subtotalMinor} currency={i.currency} /> }, { id: "tax", head: { ar: "الضريبة", en: "Tax" }, end: true, from: "md", cell: (i) => <Money minor={i.taxMinor} currency={i.currency} /> },
    { id: "total", head: { ar: "الإجمالي", en: "Total" }, end: true, sort: (i) => i.totalMinor, cell: (i) => <Money minor={i.totalMinor} currency={i.currency} className="font-semibold" /> }, { id: "go", head: { ar: "المستند", en: "Document" }, end: true, from: "sm", cell: (i) => <Btn icon="print" kind="quiet" onClick={() => open(i)}>{t({ ar: "افتح واطبع", en: "Open and print" })}</Btn> },
  ];
  return <><PageHead title={t({ ar: "الفواتير", en: "Invoices" })} lead={t({ ar: "فاتورة واحدة عن كل شهر، بكل شحنة اكتملت فيه.", en: "One invoice per month, listing every parcel completed in it." })} /><Panel flush><DataTable rows={q.data} error={q.error} retry={() => void q.refetch()} cols={cols} rowId={(i) => i.id} label={t({ ar: "الفواتير", en: "Invoices" })} onOpen={open} empty={<Empty icon="doc" title={t({ ar: "لا فواتير بعد", en: "No invoices yet" })} body={t({ ar: "تصدر أول فاتورة بعد نهاية الشهر الذي تُسلَّم فيه أول شحنة.", en: "Your first invoice comes after the month of your first delivery ends." })} />} /></Panel></>;
}
