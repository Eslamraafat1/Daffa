"use client";
import type { OrderDTO, OrderStatus, Page } from "@/contract";
import { type Analytics, type Overview as Data, useApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Link, useRouter } from "@/i18n/routing";
import { Btn, DataTable, Empty, fmtDate, Load, Money, PageHead, Panel, parcels, Rows, TimeChart, useL, useMe, type Point, TZ } from "../portal";
import { hrefOf, shortCols } from "./common";
import { Vehicle } from "../site/vehicle";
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
  const print = last.data?.items.filter((x) => ["confirmed", "offering", "assigned"].includes(x.status)) ?? [];
  return (
    <>
      <PageHead title={line} lead={<time suppressHydrationWarning>{fmtDate(new Date(), l, "weekday", m.country, TZ[m.country])}</time>} actions={<><Btn href="/merchant/orders/import" icon="upload">{t({ ar: "استورد ملفًا", en: "Import a file" })}</Btn><Btn href="/merchant/orders/new" kind="primary" icon="plus" className="max-md:hidden">{t({ ar: "شحنة جديدة", en: "New order" })}</Btn></>} />
      {empty ? <Panel flush><Empty title={t({ ar: "ابدأ بشحنة واحدة", en: "Start with one parcel" })} body={t({ ar: "أضف عنوان الاستلام، ثم اكتب بيانات المستلم. السعر يظهر قبل أن تؤكد، والبوليصة تُطبع فورًا.", en: "Add where we collect from, then the recipient. You see the price before you confirm, and the waybill prints right away." })} action={<><Btn kind="primary" href="/merchant/orders/new" icon="plus">{t({ ar: "أنشئ أول شحنة", en: "Create your first order" })}</Btn><Btn href="/merchant/addresses" icon="pin">{t({ ar: "أضف عنوان استلام", en: "Add a pickup address" })}</Btn></>} /></Panel> : <>
        <Load q={o} rows={2}>{() => <Line n={n} />}</Load>
        {stuck > 0 && <Panel className="mt-6" flush title={t({ ar: "تنتظر قرارك", en: "Waiting for your decision" })} note={t({ ar: "تعذّر تسليمها. أعد المحاولة أو أرجعها إليك.", en: "Delivery failed. Try again or bring them back." })}><Decisions /></Panel>}
        <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <Panel flush title={t({ ar: "آخر الشحنات", en: "Latest orders" })} side={<>{print.length > 1 && <Btn kind="quiet" icon="print" onClick={() => window.open(`/${l}/merchant/print?codes=${print.map((x) => x.code).join()}`, "_blank", "noopener")}>{t({ ar: "اطبع بوالص المنتظِرة", en: "Print waiting waybills" })}</Btn>}<Btn kind="quiet" href="/merchant/orders">{t({ ar: "كل الشحنات", en: "All orders" })}</Btn></>}><DataTable rows={last.data?.items} error={last.error} retry={() => void last.refetch()} cols={shortCols} rowId={(x) => x.id} label={t({ ar: "آخر الشحنات", en: "Latest orders" })} onOpen={(x) => router.push(hrefOf(x))} /></Panel>
          <div className="space-y-6">
            <Panel title={t({ ar: "حسابك عندنا", en: "Your account with us" })} copy="pink" side={<Link href="/merchant/wallet" className="link font-medium">{t({ ar: "افتح المحفظة", en: "Open wallet" })}</Link>}><Load q={o} rows={3}>{({ wallet: w }) => <Rows rows={[{ k: t({ ar: "جاهز للتحويل إليك", en: "Ready to pay out" }), v: <Money minor={w.readyMinor} currency={w.currency} className="font-semibold" /> }, { k: t({ ar: "مع السائقين الآن", en: "With drivers now" }), v: <Money minor={w.withDriversMinor} currency={w.currency} /> }, w.netMinor - w.readyMinor - w.withDriversMinor !== 0 && { k: t({ ar: "دفعات قيد التحويل وفروق", en: "Payouts under way, adjustments" }), v: <Money minor={w.netMinor - w.readyMinor - w.withDriversMinor} currency={w.currency} /> }, { k: t({ ar: "صافي رصيدك", en: "Net balance" }), v: <Money minor={w.netMinor} currency={w.currency} className="text-[1.3rem]" />, strong: true }]} />}</Load></Panel>
            <Panel title={t({ ar: "آخر 14 يومًا", en: "Last 14 days" })}><Load q={a} rows={5}>{(d) => <TimeChart height={200} title={t({ ar: "عدد الشحنات المنشأة كل يوم في آخر 14 يومًا", en: "Orders created per day over the last 14 days" })} head={t({ ar: "اليوم", en: "Day" })} points={daysBack(d.daily, 14, l, m.country)} series={[{ key: "delivered", label: t({ ar: "سُلّمت", en: "Delivered" }) }, { key: "other", label: t({ ar: "أخرى", en: "Other" }), color: "pink" }]} />}</Load></Panel>
          </div>
        </div>
      </>}
    </>
  );
}
/** The route with its stops. Each stop opens the parcels standing there. */
function Line({ n }: { n: (s: OrderStatus[]) => number }) {
  const { t } = useL();
  return <section aria-label={t({ ar: "أين شحناتك الآن", en: "Where your parcels are" })} className="overflow-clip bg-surface p-3 sm:p-5">
    <div aria-hidden="true" className="day-road mb-3 grid grid-cols-6 max-md:hidden">{STOPS.map((x, i) => <span key={x.en}>{n(x.s) > 0 && <i className={i > 0 && i < 5 ? "go" : undefined}>{i === 0 || i === 5 ? <svg viewBox="0 0 60 50" className="block w-11"><path d="M4 10h52v38H4z" fill="#D9B27C" stroke="#11153A" strokeWidth="3" /><path d="M25 10h10v38H25z" fill={i ? "#5FD6A2" : "#2536D9"} />{i === 5 && <path d="m18 27 9 9 17-19" fill="none" stroke="#11153A" strokeWidth="6" />}</svg> : <Vehicle kind={i === 1 ? "bike" : i === 3 ? "van" : "car"} />}</i>}</span>)}</div><ol className="grid md:grid-cols-6">{STOPS.map((x, i) => { const c = n(x.s), done = i === 5; return <li key={x.en} className="relative"><span aria-hidden="true" className={cn("absolute max-md:bottom-0 max-md:start-[18px] max-md:top-0 max-md:border-s-[3px] md:inset-x-0 md:top-[17px] md:border-t-[3px]", "border-carbon", i === 0 && "max-md:top-1/2 md:start-[18px]", done && "max-md:bottom-1/2 md:end-auto md:w-[18px]")} /><Link href={`/merchant/orders?status=${x.s.find((s) => n([s])) ?? x.s[0]}`} className="group relative flex items-center gap-4 rounded-sheet p-1 hover:bg-sunk md:flex-col md:items-start md:gap-2 md:pb-2"><span aria-hidden="true" className={cn("grid size-7 shrink-0 place-items-center border-[3px] border-carbon", c ? "bg-carbon" : "bg-surface")}>{c > 0 && <span className="size-2 bg-on-carbon" />}</span><span className="flex flex-1 items-baseline justify-between gap-3 md:block"><span className={cn("order-2 block font-display text-[1.6rem] font-bold leading-none tabular-nums md:text-[2.2rem]", !c && "text-muted opacity-60")}>{c}</span><span className="block font-medium leading-snug md:mt-1">{t(x)}</span></span></Link></li>; })}</ol></section>;
}
