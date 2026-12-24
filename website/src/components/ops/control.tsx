"use client";
import { useMemo, useRef, useState } from "react";
import { STATUS_LABELS, type OrderDTO } from "@/contract";
import { api, useAct, useApi } from "@/lib/api";
import { cn, type L } from "@/lib/cn";
import { useLiveEvent } from "@/lib/live";
import { Link, useRouter } from "@/i18n/routing";
import { Ago, Btn, Code, DataTable, Empty, fmtDate, Icon, Load, MapView, Mark, Money, PageHead, Panel, parcels, StatusMark, toast, useFilters, useL, VEHICLE_LABELS, type Col, type LngLat, type MapLine, type MapMarker } from "../portal";
import { City, cleanName, COUNTRIES, CountryTabs, Demo, DISPATCH, failText, orderHref, ORDER_PATHS, Tel, useCan, useOpsMove, Sep } from "./common";
import type { Alert, Board, BoardDriver, BoardOrder } from "./types";

export function Control() {
  const { t } = useL(), [f, setF] = useFilters(["c"] as const), c = COUNTRIES[f.c] ? f.c : "", q = useApi<Board>("/ops/board", c ? { country: c } : {}), can = useCan();
  const open = q.data?.countries.filter((x) => !c || x.code === c).reduce((a, x) => a + x.open, 0);
  return (
    <>
      <PageHead title={open === undefined ? t({ ar: "غرفة التحكم", en: "Control room" }) : open ? t({ ar: `${parcels(open, "ar")} مفتوحة الآن`, en: `${parcels(open, "en")} open right now` }) : t({ ar: "لا شحنات مفتوحة الآن", en: "Nothing open right now" })} actions={<><Btn href="/ops/orders" icon="parcel">{t({ ar: "كل الشحنات", en: "All orders" })}</Btn>{can(DISPATCH) && <Btn href={c ? `/ops/dispatch?c=${c}` : "/ops/dispatch"} kind="primary" icon="route" className="max-md:hidden">{t({ ar: "افتح لوحة التوزيع", en: "Open the board" })}</Btn>}</>} />
      <div className="mb-5"><CountryTabs all value={c} onChange={(x) => setF({ c: x })} counts={q.data && Object.fromEntries(q.data.countries.map((x) => [x.code, x.open]))} /></div>
      <Load q={q} rows={10}>{(b) => <Room b={b} c={c} pick={(x) => setF({ c: x })} />}</Load>
    </>
  );
}

function Room({ b, c, pick }: { b: Board; c: string; pick: (c: string) => void }) {
  const { t } = useL(), n = (s: OrderDTO["status"][]) => b.orders.filter((o) => s.includes(o.status)).length, here = b.countries.filter((x) => !c || x.code === c), online = here.reduce((a, x) => a + x.online, 0), all = here.reduce((a, x) => a + x.drivers, 0), at = c ? `&country=${c}` : "";
  const cells: { k: string; v: string | number; href: string; bad?: boolean }[] = [
    { k: t({ ar: "تنتظر سائقًا", en: "Waiting" }), v: n(["confirmed", "offering"]), href: `/ops/orders?status=confirmed${at}` }, { k: t({ ar: "ينتظرها التاجر", en: "To collect" }), v: n(["assigned"]), href: `/ops/orders?status=assigned${at}` },
    { k: t({ ar: "في الطريق", en: "On the road" }), v: n(["picked_up", "in_transit", "rescheduled"]), href: `/ops/orders?status=in_transit${at}` }, { k: t({ ar: "خرجت للتسليم", en: "Out for delivery" }), v: n(["out_for_delivery"]), href: `/ops/orders?status=out_for_delivery${at}` },
    { k: t({ ar: "تعذّر تسليمها", en: "Failed" }), v: n(["delivery_failed"]), href: `/ops/orders?status=delivery_failed${at}`, bad: true }, { k: t({ ar: "سُلّمت في 24 ساعة", en: "Delivered, 24 h" }), v: b.last24h.delivered, href: `/ops/orders?status=delivered${at}` }, { k: t({ ar: "سائق في الوردية", en: "Drivers on shift" }), v: `${online}/${all}`, href: `/ops/drivers?${c ? `country=${c}` : ""}` },
  ];
  return (
    <>
      <ol className="mb-6 grid grid-cols-2 border-y-2 border-ink min-[480px]:grid-cols-4 xl:grid-cols-7">{cells.map((x, i) => <li key={x.k} className={cn("border-line max-xl:border-b xl:border-e xl:last:border-e-0", i % 2 === 0 && "max-[479px]:border-e", i % 4 !== 3 && "min-[480px]:max-xl:border-e", i === 6 && "max-[479px]:col-span-2")}><Link href={x.href} className="flex h-full items-baseline justify-between gap-2 px-3 py-2.5 hover:bg-surface xl:block"><span className={cn("print order-2 text-[2.1rem] leading-none xl:block xl:text-[2.6rem]", x.bad && Number(x.v) > 0 && "text-bad", !x.v && "text-muted")}><bdi dir="ltr">{x.v}</bdi></span><span className="text-[.95rem] leading-snug xl:mt-1 xl:block">{x.k}</span></Link></li>)}</ol>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem] xl:grid-cols-[minmax(0,1fr)_25rem]">
        <div className="min-w-0 space-y-6"><LiveMap key={c} b={b} c={c} pick={pick} /><Waiting b={b} /></div>
        <div className="min-w-0 space-y-6"><Decisions alerts={b.alerts} orders={b.orders} drivers={b.drivers} /><Wire b={b} /></div>
      </div>
    </>
  );
}

/* ---------- map ---------- */
const avg = (p: LngLat[]): LngLat => [p.reduce((a, x) => a + x[0], 0) / p.length, p.reduce((a, x) => a + x[1], 0) / p.length];
/** A driver's stops in the order they will be driven. */
export function pathOf(d: { lat: number | null; lng: number | null }, orders: OrderDTO[]): LngLat[] {
  const stops = [...orders].sort((a, b) => (a.stopSequence ?? 99) - (b.stopSequence ?? 99)).flatMap((o): LngLat[] => o.status === "assigned" ? [o.pickup, o.dropoff] : o.status === "returning" ? [o.pickup] : [o.dropoff]);
  return [...(d.lat !== null && d.lng !== null ? [[d.lng, d.lat] as LngLat] : []), ...stops];
}
function LiveMap({ b, c, pick }: { b: Board; c: string; pick: (c: string) => void }) {
  const { t } = useL(), [moved, setMoved] = useState<Record<string, LngLat>>({}), [sel, setSel] = useState<string | null>(null);
  useLiveEvent((m) => { if (m.type === "driver") setMoved((s) => ({ ...s, [m.driverId]: [m.lng, m.lat] })); });
  const drivers = useMemo(() => b.drivers.filter((d) => d.lat !== null && d.lng !== null && (d.online || d.active)).map((d) => ({ ...d, lng: moved[d.id]?.[0] ?? d.lng, lat: moved[d.id]?.[1] ?? d.lat })), [b.drivers, moved]);
  const driver = drivers.find((d) => d.id === sel), order = b.orders.find((o) => o.id === sel), theirs = useMemo(() => (driver ? b.orders.filter((o) => o.driverId === driver.id && o.status !== "delivery_failed") : []), [driver, b.orders]);
  // From far away seven cities are seven piles, so each country is one numbered marker until one is opened.
  const markers = useMemo<MapMarker[]>(() => {
    if (!c) return b.countries.flatMap((x) => { const pts = b.orders.filter((o) => o.country === x.code).map((o) => o.pickup as LngLat); return pts.length ? [{ id: x.code, at: avg(pts), role: "daffa" as const, tag: String(x.open), label: `${t(COUNTRIES[x.code]!)}: ${x.open}` }] : []; });
    const focus = driver ? theirs : b.orders;
    return [...focus.flatMap((o): MapMarker[] => ["confirmed", "offering", "assigned"].includes(o.status) ? [{ id: o.id, at: o.pickup, role: "merchant", label: `${o.code}, ${o.merchantName}`, dim: o.status === "assigned" && !driver, ...(driver ? { tag: String(o.stopSequence ?? "") } : {}) }] : [{ id: o.id, at: o.dropoff, role: "recipient", label: `${o.code}, ${o.recipientName}`, dim: !driver && o.status !== "out_for_delivery", ...(driver ? { tag: String(o.stopSequence ?? "") } : {}) }]), ...(driver ? [driver] : drivers).map((d): MapMarker => ({ id: d.id, at: [d.lng!, d.lat!], role: "driver", label: cleanName(d.name), dim: !d.online, tag: driver ? cleanName(d.name) : undefined }))];
  }, [b, c, driver, drivers, theirs, t]);
  const lines = useMemo<MapLine[]>(() => (driver ? [{ id: "plan", path: pathOf(driver, theirs) }] : order ? [{ id: "leg", path: [order.pickup, order.dropoff], dashed: true }] : []), [driver, order, theirs]);
  return (
    <section aria-label={t({ ar: "الخريطة الحية", en: "Live map" })} className="overflow-hidden rounded-sheet bg-surface">
      <MapView label={t({ ar: "خريطة السائقين والشحنات", en: "Map of drivers and parcels" })} markers={markers} lines={lines} fitKey={`${c}|${driver?.id ?? ""}`} zoom={4} center={[44, 26]} onMarker={(id) => (c ? setSel(id === sel ? null : id) : pick(id))} className="h-[22rem] lg:h-[30rem]" />
      <div className="flex min-h-14 flex-wrap items-center gap-x-6 gap-y-2 px-4 py-2.5">
        {driver ? <><span className="flex items-center gap-2 font-semibold"><Icon name={driver.vehicle ? VEHICLE_LABELS[driver.vehicle].icon : "user"} /><Link href={`/ops/drivers/${driver.id}`} className="hover:text-carbon">{cleanName(driver.name)}</Link><Demo on={driver.isDemo} /></span><Tel to={driver.phone} /><span>{t({ ar: "معه", en: "Carrying" })} <span className="print text-[1.25rem]"><bdi dir="ltr">{driver.active}/{driver.maxOrders}</bdi></span></span>{driver.cash.heldMinor > 0 && <span>{t({ ar: "نقد", en: "Cash" })} <Money minor={driver.cash.heldMinor} currency={driver.currency} /></span>}{driver.lastSeenAt && <span className="text-muted">{t({ ar: "آخر موقع", en: "Seen" })} <Ago at={driver.lastSeenAt} /></span>}<Btn kind="quiet" icon="close" className="ms-auto" onClick={() => setSel(null)}>{t({ ar: "كل السائقين", en: "Everyone" })}</Btn></>
          : order ? <><Link href={orderHref(order)} className="hover:text-carbon"><Code>{order.code}</Code></Link><StatusMark status={order.status} /><span className="min-w-0 truncate"><bdi>{order.merchantName}</bdi><Sep /><City o={order} /></span><Btn kind="quiet" icon="close" className="ms-auto" onClick={() => setSel(null)}>{t({ ar: "أغلق", en: "Close" })}</Btn></>
          : c ? <Legend /> : <span className="text-muted">{t({ ar: "اختر بلدًا لترى سائقيه وشحناته.", en: "Open a country to see its drivers and parcels." })}</span>}
      </div>
    </section>
  );
}
function Legend() { const { t } = useL(); return <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[.93rem]">{([["bg-yellow", { ar: "سائق", en: "Driver" }], ["bg-pink", { ar: "استلام من تاجر", en: "Pickup at a merchant" }], ["bg-ink", { ar: "تسليم", en: "Drop-off" }]] as [string, L][]).map(([k, x]) => <li key={k} className="flex items-center gap-2"><span aria-hidden="true" className={cn("size-3", k)} />{t(x)}</li>)}<li className="text-muted">{t({ ar: "اختر أي علامة لتتبعها.", en: "Choose a marker to follow it." })}</li></ul>; }

/* ---------- what needs a person ---------- */
function Decisions({ alerts, orders, drivers }: { alerts: Alert[]; orders: BoardOrder[]; drivers: BoardDriver[] }) {
  const { t } = useL(), can = useCan()(DISPATCH), move = useOpsMove((o) => toast(o.status === "returning" ? t({ ar: "ستعود إلى التاجر", en: "It's going back to the merchant" }) : t({ ar: "سيعيد السائق المحاولة", en: "The driver will try again" }))), rank = { failed: 0, silent: 1, cash: 2, waiting: 3, margin: 4 }, list = [...alerts].sort((a, b) => rank[a.kind] - rank[b.kind]), [more, setMore] = useState(false), shown = more ? list : list.slice(0, 6);
  return (
    <Panel flush title={t({ ar: "يحتاج قرارك", en: "Needs a decision" })} side={list.length > 0 && <span className="print text-[1.5rem] leading-none">{list.length}</span>}>
      {!list.length ? <p className="flex items-center gap-3 px-5 py-6 text-muted"><Icon name="check" className="size-5 text-ok" />{t({ ar: "لا شيء عالق. كل شيء يسير وحده.", en: "Nothing is stuck. Everything is moving on its own." })}</p> : <ul>{shown.map((a) => {
        const o = "orderId" in a ? orders.find((x) => x.id === a.orderId) : undefined, d = "driverId" in a ? drivers.find((x) => x.id === a.driverId) : undefined, busy = move.isPending && move.variables?.id === o?.id;
        return <li key={`${a.kind}${o?.id ?? d?.id}`} className="border-b border-line px-5 py-3 last:border-0">
          <div className="flex items-baseline justify-between gap-3"><Mark tone={a.kind === "failed" ? "bad" : "warn"}>{a.kind === "failed" ? t(failText(a.reason)) : a.kind === "waiting" ? t({ ar: "بلا سائق", en: "No driver" }) : a.kind === "margin" ? t({ ar: "هامش أقل من الحد", en: "Margin under the floor" }) : a.kind === "cash" ? t({ ar: "معه نقد كثير", en: "Holding a lot of cash" }) : t({ ar: "انقطع موقعه", en: "Location went silent" })}</Mark>{a.kind === "waiting" && o && <span className="text-[.93rem] text-muted"><Ago at={o.createdAt} /></span>}{(a.kind === "cash" || a.kind === "silent") && d && (a.kind === "cash" ? <Money minor={d.cash.heldMinor} currency={d.currency} className="font-semibold" /> : d.lastSeenAt && <span className="text-[.93rem] text-muted"><Ago at={d.lastSeenAt} /></span>)}</div>
          {o ? <p className="mt-0.5 flex flex-wrap items-center gap-x-3"><Link href={orderHref(o)} className="hover:text-carbon"><Code>{o.code}</Code></Link><span className="text-[.95rem] text-muted"><bdi>{o.merchantName}</bdi><Sep /><City o={o} />{o.driverName && ` · ${cleanName(o.driverName)}`}</span></p> : d && <p className="mt-0.5 flex flex-wrap items-center gap-x-3"><Link href={`/ops/drivers/${d.id}`} className="font-medium hover:text-carbon">{cleanName(d.name)}</Link><Tel to={d.phone} /></p>}
          {can && o && a.kind === "failed" && <div className="mt-2 flex flex-wrap gap-2"><Btn busy={busy && move.variables?.to === "rescheduled"} onClick={() => move.mutate({ id: o.id, to: "rescheduled" })}>{t({ ar: "أعد المحاولة", en: "Try again" })}</Btn><Btn kind="quiet" busy={busy && move.variables?.to === "returning"} onClick={() => move.mutate({ id: o.id, to: "returning" })}>{t({ ar: "أرجعها للتاجر", en: "Return to merchant" })}</Btn></div>}
          {can && o && a.kind === "waiting" && <Btn kind="quiet" className="-ms-3 mt-1 text-carbon" href={`/ops/dispatch?c=${o.country}&o=${o.id}`}>{t({ ar: "اختر لها سائقًا", en: "Choose a driver" })}</Btn>}
        </li>; })}</ul>}
      {list.length > 6 && <button type="button" onClick={() => setMore(!more)} aria-expanded={more} className="min-h-12 w-full border-t border-line px-5 text-start font-medium text-carbon">{more ? t({ ar: "اعرض الأهم فقط", en: "Show the top six" }) : t({ ar: `اعرض الباقي (${list.length - 6})`, en: `Show the other ${list.length - 6}` })}</button>}
    </Panel>
  );
}
function Waiting({ b }: { b: Board }) {
  const { t } = useL(), router = useRouter(), can = useCan()(DISPATCH), rows = useMemo(() => b.orders.filter((o) => ["confirmed", "offering"].includes(o.status)), [b.orders]);
  const offer = useAct<{ offered: string | null }, string>((id) => api("POST", `/ops/orders/${id}/offer`), { refresh: ORDER_PATHS, onDone: (r) => toast(r.offered ? t({ ar: "عُرضت على أفضل سائق، وأمامه 30 ثانية", en: "Offered to the best driver, who has 30 seconds" }) : t({ ar: "لا يوجد سائق مناسب الآن", en: "Nobody suitable right now" }), !r.offered) });
  const cols = useMemo<Col<BoardOrder>[]>(() => [
    { id: "code", head: { ar: "الشحنة", en: "Order" }, cell: (o) => <div><Link href={orderHref(o)} className="hover:text-carbon"><Code>{o.code}</Code></Link><div className="text-[.9rem] text-muted sm:hidden"><bdi>{o.merchantName}</bdi><Sep /><City o={o} /></div></div> },
    { id: "from", head: { ar: "من", en: "From" }, from: "sm", sort: (o) => o.merchantName, cell: (o) => <div>{o.merchantName}<div className="text-[.9rem] text-muted"><City o={o} /></div></div> },
    { id: "age", head: { ar: "أُنشئت", en: "Created" }, from: "md", sort: (o) => new Date(o.createdAt).getTime(), cell: (o) => <Ago at={o.createdAt} country={o.country} /> },
    { id: "cod", head: { ar: "التحصيل", en: "Collect" }, end: true, from: "sm", cell: (o) => (o.codMinor ? <Money minor={o.codMinor} currency={o.currency} /> : <span className="text-muted">—</span>) },
    { id: "act", head: { ar: "العرض", en: "Offer" }, end: true, cell: (o) => o.offer ? <Mark tone="move">{cleanName(b.drivers.find((d) => d.id === o.offer!.driverId)?.name ?? "")}</Mark> : can ? <Btn busy={offer.isPending && offer.variables === o.id} onClick={() => offer.mutate(o.id)}>{t({ ar: "اعرضها الآن", en: "Offer now" })}</Btn> : <Mark tone="idle">{t({ ar: "لم تُعرض", en: "Not offered" })}</Mark> },
  ], [b.drivers, can, offer, t]);
  return <Panel flush title={t({ ar: "الطابور", en: "The queue" })} note={t({ ar: "شحنات مؤكدة تنتظر سائقًا، الأقدم أولًا", en: "Confirmed parcels without a driver, oldest first" })}><DataTable rows={rows} cols={cols} rowId={(o) => o.id} label={t({ ar: "الطابور", en: "The queue" })} onOpen={can ? (o) => router.push(`/ops/dispatch?c=${o.country}&o=${o.id}`) : (o) => router.push(orderHref(o))} empty={<Empty compact icon="check" title={t({ ar: "الطابور فارغ", en: "The queue is empty" })} body={t({ ar: "كل شحنة مؤكدة وجدت سائقها.", en: "Every confirmed parcel has found its driver." })} />} /></Panel>;
}

/** Status changes as they happen, like the paper that comes out of the counter printer. */
function Wire({ b }: { b: Board }) {
  const { t, l } = useL(), [rows, set] = useState<{ id: number; code: string; status: OrderDTO["status"]; who: string | null; at: Date }[]>([]), last = useRef(new Map(b.orders.map((o) => [o.code, o.status])));
  // An order is published again when only its place in a route changes; the tape is for changes of status.
  useLiveEvent((m) => { if (m.type !== "order" || last.current.get(m.code) === m.status) return; last.current.set(m.code, m.status); set((r) => [{ id: (r[0]?.id ?? 0) + 1, code: m.code, status: m.status, who: b.drivers.find((d) => d.id === m.driverId)?.name ?? null, at: new Date() }, ...r].slice(0, 14)); });
  return <section aria-label={t({ ar: "الشريط الحي", en: "Live tape" })}><div className="bg-ink px-5 py-2 font-semibold text-bg">{t({ ar: "الشريط الحي", en: "Live tape" })}</div><div className="perf-b min-h-28 bg-surface pb-4"><ol aria-live="off">{rows.map((r) => <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 border-b border-dashed border-line px-5 py-1.5 motion:animate-[p-in_.25s_ease-out]"><time className="text-[.86rem] tabular-nums text-muted" dateTime={r.at.toISOString()}>{fmtDate(r.at, l, "time")}</time><Link href={`/ops/orders/${r.code}`} className="hover:text-carbon"><Code className="text-[1.2em]">{r.code}</Code></Link><span className="text-[.95rem]">{t(STATUS_LABELS[r.status])}{r.who && <span className="text-muted"> · {cleanName(r.who)}</span>}</span></li>)}</ol>{!rows.length && <p className="px-5 py-5 text-muted">{t({ ar: "تُطبع هنا كل حركة لحظة وقوعها منذ فتحت الصفحة.", en: "Every movement prints here the moment it happens, from when you opened this page." })}</p>}</div></section>;
}
