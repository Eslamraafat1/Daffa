"use client";
import { useState } from "react";
import { FAIL_REASONS, type OrderDTO, type Page } from "@/contract";
import { useApi } from "@/lib/api";
import { useRouter } from "@/i18n/routing";
import { Link } from "@/i18n/routing";
import { Ago, Btn, Code, Confirm, DataTable, Empty, Load, Ltr, PageHead, Panel, phone, Tabs, toast, useL, type Col } from "../portal";
import { CityName, Comma, hrefOf, orderCols, useMove } from "./common";

/** Failed deliveries with the two moves a merchant may make. Shared by the overview and the returns page. */
export function Decisions() {
  const { t } = useL(), q = useApi<Page<OrderDTO>>("/orders", { status: "delivery_failed", limit: 50 });
  return <Load q={q} rows={2}>{(d) => !d.items.length ? <Empty compact icon="check" title={t({ ar: "لا شيء ينتظر قرارك", en: "Nothing is waiting for you" })} body={t({ ar: "إذا تعذّر تسليم شحنة ستجدها هنا مع السبب.", en: "If a delivery fails you'll find it here with the reason." })} /> : <ul>{d.items.map((o) => <li key={o.id} className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b border-line px-5 py-4 last:border-0"><div className="min-w-0 flex-1 basis-64"><div className="font-semibold text-bad">{o.failReason ? t(FAIL_REASONS[o.failReason]) : t({ ar: "تعذّر التسليم", en: "Delivery failed" })}</div><div>{o.recipientName}<Comma /><CityName o={o} /> · <a href={`tel:${o.recipientPhone}`} className="link"><Ltr>{phone(o.recipientPhone)}</Ltr></a></div><div className="text-muted"><Link href={hrefOf(o)} className="hover:text-carbon"><Code>{o.code}</Code></Link> · <Ago at={o.updatedAt} /></div></div><MoveBtns o={o} /></li>)}</ul>}</Load>;
}
export function MoveBtns({ o, onDone }: { o: OrderDTO; onDone?: () => void }) {
  const { t } = useL(), [ask, setAsk] = useState<"rescheduled" | "returning" | null>(null), [note, setNote] = useState("");
  const move = useMove((r) => { setAsk(null); setNote(""); toast(r.status === "returning" ? t({ ar: "الشحنة عائدة إليك", en: "The parcel is coming back to you" }) : t({ ar: "سيعيد السائق المحاولة", en: "The driver will try again" })); onDone?.(); });
  return <div className="flex flex-wrap gap-2.5"><Btn kind="primary" icon="clock" onClick={() => setAsk("rescheduled")}>{t({ ar: "أعد المحاولة", en: "Try again" })}</Btn><Btn icon="returns" onClick={() => setAsk("returning")}>{t({ ar: "أرجعها إليّ", en: "Bring it back" })}</Btn>
    <Confirm open={ask === "rescheduled"} onClose={() => setAsk(null)} busy={move.isPending} onYes={() => move.mutate({ id: o.id, to: "rescheduled", note: note.trim() || undefined })} title={t({ ar: "محاولة تسليم ثانية", en: "Another delivery attempt" })} yes={t({ ar: "أعد جدولة التسليم", en: "Reschedule delivery" })}><label className="block font-medium">{t({ ar: "ملاحظة للسائق", en: "Note for the driver" })} <span className="font-normal text-muted">{t({ ar: "اختياري", en: "Optional" })}</span><input className="field mt-1.5" maxLength={400} value={note} onChange={(e) => setNote(e.target.value)} placeholder={t({ ar: "مثل: المستلم موجود بعد السادسة مساءً", en: "For example: home after 6 pm" })} /></label></Confirm>
    <Confirm open={ask === "returning"} onClose={() => setAsk(null)} busy={move.isPending} onYes={() => move.mutate({ id: o.id, to: "returning" })} title={t({ ar: "إرجاع الشحنة إلى متجرك؟", en: "Return this parcel to your store?" })} body={t({ ar: "يعيدها السائق إلى عنوان الاستلام، ولا يمكن إيقاف الإرجاع بعد التأكيد. تُحسب أجرة الشحن دون رسوم التحصيل.", en: "The driver brings it to your pickup address, and this can't be undone. You pay shipping without the cash-handling fee." })} yes={t({ ar: "أرجعها إليّ", en: "Bring it back" })} />
  </div>;
}
export function Returns() {
  const { t } = useL(), router = useRouter(), [tab, set] = useState<"decide" | "returning" | "returned">("decide"), q = useApi<Page<OrderDTO>>(tab === "decide" ? null : "/orders", { status: tab, limit: 100 }), n = useApi<{ byStatus: Record<string, number> }>("/merchant/overview").data?.byStatus;
  const cols: Col<OrderDTO>[] = [...orderCols.slice(0, 3), { id: "why", head: { ar: "السبب", en: "Reason" }, from: "md", cell: (o) => o.failReason ? t(FAIL_REASONS[o.failReason]) : "—" }, orderCols.find((c) => c.id === "price")!, orderCols.find((c) => c.id === "at")!];
  return <><PageHead title={t({ ar: "المرتجعات", en: "Returns" })} lead={t({ ar: "كل شحنة لم تصل: ماذا حدث، وأين هي الآن.", en: "Every parcel that didn't arrive: what happened and where it is now." })} /><Panel flush><Tabs label={t({ ar: "مراحل الإرجاع", en: "Return stages" })} value={tab} onChange={set} tabs={[{ id: "decide", label: t({ ar: "تنتظر قرارك", en: "Your decision" }), count: n?.delivery_failed ?? 0 }, { id: "returning", label: t({ ar: "عائدة إليك", en: "Coming back" }), count: n?.returning ?? 0 }, { id: "returned", label: t({ ar: "وصلت إليك", en: "Back with you" }), count: n?.returned ?? 0 }]} />
    {tab === "decide" ? <Decisions /> : <DataTable rows={q.data?.items} error={q.error} retry={() => void q.refetch()} cols={cols} rowId={(o) => o.id} label={t({ ar: "المرتجعات", en: "Returns" })} onOpen={(o) => router.push(hrefOf(o))} empty={<Empty icon="returns" title={tab === "returning" ? t({ ar: "لا شحنات عائدة الآن", en: "Nothing is on its way back" }) : t({ ar: "لم يُرجَع شيء بعد", en: "Nothing has been returned yet" })} />} />}</Panel></>;
}
