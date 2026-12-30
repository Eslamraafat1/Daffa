"use client";
import type { OrderDTO, OrderStatus, Page } from "@/contract";
import { type Analytics, type Overview as Data, useApi } from "@/lib/api";
import { Link, useRouter } from "@/i18n/routing";
import { Btn, DataTable, Empty, fmtDate, HarbourHead, Load, Money, num, pct, RankBars, Roll, Panel, parcels, Rows, TimeChart, useL, useMe, type Point, TZ } from "../portal";
import { hrefOf, shortCols } from "./common";
import { Decisions } from "./returns";

const STOPS: { s: OrderStatus[]; ar: string; en: string }[] = [
  { s: ["confirmed", "offering"], ar: "تنتظر سائقًا", en: "Waiting for a driver" }, { s: ["assigned"], ar: "السائق قادم إليك", en: "Driver on the way to you" }, { s: ["picked_up"], ar: "استلمها السائق", en: "Picked up" },
  { s: ["in_transit"], ar: "في الطريق", en: "In transit" }, { s: ["out_for_delivery"], ar: "خرجت للتسليم", en: "Out for delivery" }, { s: ["delivered"], ar: "سُلِّمت", en: "Delivered" },
];
export function daysBack(rows: Analytics["daily"], days: number, l: string, country: string): Point[] {
  const by = new Map(rows.map((r) => [r.day, r])); return Array.from({ length: days }, (_, i) => { const d = new Date(Date.now() - (days - 1 - i) * 86_400_000), k = d.toISOString().slice(0, 10), r = by.get(k); return { x: k, label: fmtDate(`${k}T12:00:00Z`, l, "day", country), v: { delivered: r?.delivered ?? 0, other: (r?.total ?? 0) - (r?.delivered ?? 0) } }; });
}
export function Overview() {
  const { t, l } = useL(), me = useMe(), m = me.merchant!, router = useRouter(), o = useApi<Data>("/merchant/overview"), last = useApi<Page<OrderDTO>>("/orders", { limit: 8 }), a = useApi<Analytics>("/merchant/analytics", { days: 14 });
  const n = (s: OrderStatus[]) => s.reduce((x, k) => x + (o.data?.byStatus[k] ?? 0), 0), moving = n(["confirmed", "offering", "assigned", "picked_up", "in_transit", "out_for_delivery", "rescheduled"]), stuck = n(["delivery_failed"]), empty = o.data && !Object.keys(o.data.byStatus).length;
  const line = !o.data ? t({ ar: "يومك مع دفّة", en: "Your day with Daffa" }) : empty ? t({ ar: "كل شيء جاهز لأول شحنة", en: "Ready for your first parcel" }) : moving ? t({ ar: `${parcels(moving, "ar")} في الطريق الآن`, en: `${parcels(moving, "en")} on the move` }) : t({ ar: "لا شحنات في الطريق الآن", en: "Nothing on the road right now" });
  const fleet = STOPS.slice(1, 5).flatMap((x, i) => Array.from({ length: n(x.s) }, () => (["bike", "car", "van", "car"] as const)[i]!));
  const print = last.data?.items.filter((x) => ["confirmed", "offering", "assigned"].includes(x.status)) ?? [];
  return (
    <>
      <HarbourHead kind="merchant" label={t({ ar: "أين شحناتك الآن", en: "Where your parcels are" })} fleet={fleet} stops={STOPS.map((x) => ({ id: x.en, label: t(x), n: n(x.s), href: `/merchant/orders?status=${x.s.find((s) => n([s])) ?? x.s[0]}` }))} hit={(e) => (e.type === "order" ? STOPS.findIndex((x) => x.s.includes(e.status)) : -1)} title={line} lead={<time suppressHydrationWarning>{fmtDate(new Date(), l, "weekday", m.country, TZ[m.country])}</time>} actions={<><Btn href="/merchant/orders/import" icon="upload">{t({ ar: "استورد ملفًا", en: "Import a file" })}</Btn><Btn href="/merchant/orders/new" kind="primary" icon="plus" className="max-md:hidden">{t({ ar: "شحنة جديدة", en: "New order" })}</Btn></>} />
      {empty ? <Panel flush><Empty title={t({ ar: "ابدأ بشحنة واحدة", en: "Start with one parcel" })} body={t({ ar: "أضف عنوان الاستلام، ثم اكتب بيانات المستلم. السعر يظهر قبل أن تؤكد، والبوليصة تُطبع فورًا.", en: "Add where we collect from, then the recipient. You see the price before you confirm, and the waybill prints right away." })} action={<><Btn kind="primary" href="/merchant/orders/new" icon="plus">{t({ ar: "أنشئ أول شحنة", en: "Create your first order" })}</Btn><Btn href="/merchant/addresses" icon="pin">{t({ ar: "أضف عنوان استلام", en: "Add a pickup address" })}</Btn></>} /></Panel> : <>
        <Totals a={a.data} last={o.data?.last24h} />
        {stuck > 0 && <Panel className="mt-6" flush title={t({ ar: "تنتظر قرارك", en: "Waiting for your decision" })} note={t({ ar: "تعذّر تسليمها. أعد المحاولة أو أرجعها إليك.", en: "Delivery failed. Try again or bring them back." })}><Decisions /></Panel>}
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <Panel flush title={t({ ar: "آخر الشحنات", en: "Latest orders" })} side={<>{print.length > 1 && <Btn kind="quiet" icon="print" onClick={() => window.open(`/${l}/merchant/print?codes=${print.map((x) => x.code).join()}`, "_blank", "noopener")}>{t({ ar: "اطبع بوالص المنتظِرة", en: "Print waiting waybills" })}</Btn>}<Btn kind="quiet" href="/merchant/orders">{t({ ar: "كل الشحنات", en: "All orders" })}</Btn></>}><DataTable rows={last.data?.items} error={last.error} retry={() => void last.refetch()} cols={shortCols} rowId={(x) => x.id} label={t({ ar: "آخر الشحنات", en: "Latest orders" })} onOpen={(x) => router.push(hrefOf(x))} /></Panel>
          <div className="space-y-6">
            <Panel title={t({ ar: "حسابك عندنا", en: "Your account with us" })} copy="pink" side={<Link href="/merchant/wallet" className="link font-medium">{t({ ar: "افتح المحفظة", en: "Open wallet" })}</Link>}><Load q={o} rows={3}>{({ wallet: w }) => <Rows rows={[{ k: t({ ar: "جاهز للتحويل إليك", en: "Ready to pay out" }), v: <Money minor={w.readyMinor} currency={w.currency} className="font-semibold" /> }, { k: t({ ar: "مع السائقين الآن", en: "With drivers now" }), v: <Money minor={w.withDriversMinor} currency={w.currency} /> }, w.netMinor - w.readyMinor - w.withDriversMinor !== 0 && { k: t({ ar: "دفعات قيد التحويل وفروق", en: "Payouts under way, adjustments" }), v: <Money minor={w.netMinor - w.readyMinor - w.withDriversMinor} currency={w.currency} /> }, { k: t({ ar: "صافي رصيدك", en: "Net balance" }), v: <Money minor={w.netMinor} currency={w.currency} className="text-[1.3rem]" />, strong: true }]} />}</Load></Panel>
            <Panel title={t({ ar: "آخر 14 يومًا", en: "Last 14 days" })}><Load q={a} rows={5}>{(d) => <TimeChart height={200} title={t({ ar: "عدد الشحنات المنشأة كل يوم في آخر 14 يومًا", en: "Orders created per day over the last 14 days" })} head={t({ ar: "اليوم", en: "Day" })} points={daysBack(d.daily, 14, l, m.country)} series={[{ key: "delivered", label: t({ ar: "سُلّمت", en: "Delivered" }) }, { key: "other", label: t({ ar: "أخرى", en: "Other" }), color: "pink" }]} />}</Load></Panel>
            {!!a.data?.cities.length && <Panel title={t({ ar: "إلى أين تذهب", en: "Where they go" })} note={t({ ar: "آخر 14 يومًا", en: "Last 14 days" })}><RankBars label={t({ ar: "الشحنات حسب المدينة", en: "Parcels by city" })} rows={a.data.cities.slice(0, 5).map((k) => ({ id: k.en, label: l === "en" ? k.en : k.ar, value: k.n }))} /></Panel>}
          </div>
        </div>
      </>}
    </>
  );
}
/** A fortnight in one line: how much arrives, how fast, and how today compares. */
function Totals({ a, last }: { a?: Analytics; last?: number }) {
  const { t } = useL(), x = a?.totals, done = x ? x.delivered + x.returned : 0, rate = x && done ? pct(x.delivered, done) : null, R = 42, len = 2 * Math.PI * R;
  return <section aria-label={t({ ar: "ملخص آخر 14 يومًا", en: "The last 14 days" })} className="p-sheet grid bg-surface sm:grid-cols-3">
    <div className="flex items-center gap-5 p-5"><svg viewBox="0 0 100 100" className="size-24 shrink-0 -rotate-90" aria-hidden="true"><circle cx="50" cy="50" r={R} fill="none" stroke="var(--sunk)" strokeWidth="13" /><circle cx="50" cy="50" r={R} fill="none" stroke="var(--ok)" strokeWidth="13" strokeDasharray={`${((rate ?? 0) / 100) * len} ${len}`} className="motion:transition-[stroke-dasharray] motion:duration-1000" /></svg><div><div className="font-display text-[2rem] font-extrabold leading-tight">{rate === null ? "—" : <bdi dir="ltr"><Roll n={rate} />%</bdi>}</div><div className="text-muted">{t({ ar: "وصلت من التي اكتملت", en: "Of completed parcels, arrived" })}</div></div></div>
    <div className="border-dashed border-line p-5 max-sm:border-t-2 sm:border-s-2"><div className="font-display text-[2rem] font-extrabold leading-tight">{x?.hours == null ? "—" : <><Roll n={x.hours.toFixed(1)} /> <span className="text-[1.1rem]">{t({ ar: "ساعة", en: "h" })}</span></>}</div><div className="text-muted">{t({ ar: "من الاستلام إلى الباب، في المتوسط", en: "Pickup to doorstep, on average" })}</div></div>
    <div className="border-dashed border-line p-5 max-sm:border-t-2 sm:border-s-2"><div className="font-display text-[2rem] font-extrabold leading-tight"><Roll n={num(last ?? 0)} /></div><div className="text-muted">{t({ ar: "شحنة أنشأتها في آخر 24 ساعة", en: "Parcels you created in the last 24 hours" })}</div></div>
  </section>;
}
