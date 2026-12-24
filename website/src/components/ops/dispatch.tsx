"use client";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "motion/react";
import type { OrderDTO } from "@/contract";
import { api, ApiFail, useAct, useApi, useInvalidate } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Ago, Btn, Code, Confirm, count, Empty, Fold, Icon, IconBtn, kg, km, Load, Mark, Money, PageHead, SERVICE_LABELS, StatusMark, toast, useFilters, useL, VEHICLE_LABELS } from "../portal";
import { BLOCKERS, City, cleanName, COUNTRIES, CountryTabs, OFFER_STATUS, orderHref, Score, Tel, useOpsMove, Sep } from "./common";
import { QUEUE, useSlipDrag } from "./drag";
import type { Board, BoardDriver, BoardOrder, Explain, RankedDriver } from "./types";

const BEFORE_PICKUP = ["confirmed", "offering", "assigned"];
const place = (o: OrderDTO) => (o.driverId && !["confirmed", "offering"].includes(o.status) ? o.driverId : QUEUE);

/** The wall of slips: the queue on one side, one lane per driver on the other. Choosing a slip makes the lanes explain themselves. */
export function Dispatch() {
  const { t } = useL(), [f, setF] = useFilters(["c", "o"] as const), all = useApi<Board>("/ops/board", {});
  // Open on the country with the most parcels waiting.
  const first = all.data ? [...all.data.countries].sort((a, b) => b.waiting - a.waiting || b.open - a.open)[0]?.code : undefined, c = COUNTRIES[f.c] ? f.c : (first ?? "");
  const q = useApi<Board>(c ? "/ops/board" : null, { country: c });
  return (
    <>
      <PageHead title={t({ ar: "لوحة التوزيع", en: "Dispatch board" })} lead={t({ ar: "اختر شحنة لترى ترتيب السائقين لها وسببه، أو اسحبها مباشرة إلى السائق.", en: "Choose a parcel to see how drivers rank for it and why, or drag it straight to one." })} meta={q.data && <p className="mt-1.5"><Mark tone={q.data.autoDispatch ? "ok" : "warn"}>{q.data.autoDispatch ? t({ ar: "التوزيع الآلي يعمل", en: "Automatic dispatch is on" }) : t({ ar: "التوزيع الآلي متوقف، وكل إسناد من هنا", en: "Automatic dispatch is off. Every assignment is yours." })}</Mark></p>} />
      <div className="mb-5"><CountryTabs value={c} onChange={(x) => setF({ c: x }, true)} counts={all.data && Object.fromEntries(all.data.countries.map((x) => [x.code, x.waiting]))} /></div>
      <Load q={q} rows={9}>{(b) => <Wall key={c} b={b} chosen={f.o} choose={(o) => setF({ c, o: o ?? "" })} />}</Load>
    </>
  );
}

function Wall({ b, chosen, choose }: { b: Board; chosen: string; choose: (id: string | null) => void }) {
  const { t } = useL(), inv = useInvalidate(), [sent, setSent] = useState<Record<string, string>>({}), [force, setForce] = useState<{ o: BoardOrder; driverId: string } | null>(null), [said, say] = useState(""), wall = useRef<HTMLDivElement>(null);
  // Until the server answers and the board refetches, a dropped slip already sits where it was put.
  const orders = useMemo(() => b.orders.map((o) => (sent[o.id] === undefined ? o : sent[o.id] === QUEUE ? { ...o, driverId: null, status: "confirmed" as const, offer: null } : { ...o, driverId: sent[o.id]!, status: "assigned" as const, offer: null })), [b.orders, sent]);
  const sel = orders.find((o) => o.id === chosen || o.code === chosen) ?? null, pick = sel && BEFORE_PICKUP.includes(sel.status) ? sel : null;
  const settle = useCallback(async (id: string) => { await inv("/ops/board", "/ops/orders", "/orders"); setSent((s) => { const n = { ...s }; delete n[id]; return n; }); }, [inv]);
  const undo = (id: string) => setSent((s) => { const n = { ...s }; delete n[id]; return n; }), nameOf = (id: string) => cleanName(b.drivers.find((d) => d.id === id)?.name ?? "");
  const assign = useAct<OrderDTO, { id: string; driverId: string; force?: boolean }>(({ id, driverId, force: yes }) => api("POST", `/ops/orders/${id}/assign`, { body: { driverId, force: !!yes } }), {
    onDone: (o, v) => { setForce(null); if (chosen) choose(null); toast(t({ ar: `أُسندت إلى ${nameOf(v.driverId)}`, en: `Assigned to ${nameOf(v.driverId)}` })); void settle(o.id); },
    onFail: (e, v) => { undo(v.id); if (e instanceof ApiFail && e.code === "needs_force") { const o = b.orders.find((x) => x.id === v.id); if (o) setForce({ o, driverId: v.driverId }); } },
  });
  const back = useOpsMove((o) => { toast(t({ ar: "عادت إلى الطابور", en: "Back in the queue" })); void settle(o.id); });
  const offer = useAct<{ offered: string | null }, string>((id) => api("POST", `/ops/orders/${id}/offer`), { refresh: ["/ops/board", "/ops/orders"], onDone: (r) => toast(r.offered ? t({ ar: `عُرضت على ${nameOf(r.offered)}، وأمامه 30 ثانية`, en: `Offered to ${nameOf(r.offered)}, who has 30 seconds` }) : t({ ar: "لا يوجد سائق مناسب الآن. أسندها يدويًا أو انتظر من يبدأ ورديته.", en: "Nobody suitable right now. Assign by hand, or wait for a driver to start a shift." }), !r.offered) });
  const drop = useCallback((id: string, from: string, to: string) => {
    if (to === from) return; setSent((s) => ({ ...s, [id]: to }));
    if (to === QUEUE) back.mutate({ id, to: "confirmed", note: "Returned to queue" }, { onError: () => undo(id) }); else assign.mutate({ id, driverId: to });
  }, [assign, back]);
  const { lift, over, down: grab, cancel, ghostRef, wasDrag, liftKeys, setOver } = useSlipDrag(drop), active = lift?.id ?? pick?.id ?? null, why = useApi<Explain>(active ? `/ops/orders/${active}/explain` : null, undefined, { staleTime: 8_000 }).data;
  const rank = useMemo(() => new Map((why?.ranked ?? []).map((r, i) => [r.driverId, { ...r, i }])), [why]), blocked = useMemo(() => new Map((why?.rejected ?? []).map((r) => [r.driverId, r.blockers])), [why]);

  const by = useMemo(() => { const m = new Map<string, BoardOrder[]>([[QUEUE, []]]); for (const o of orders) { const k = place(o); (m.get(k) ?? m.set(k, []).get(k)!).push(o); } for (const [k, v] of m) if (k !== QUEUE) v.sort((x, y) => (x.stopSequence ?? 99) - (y.stopSequence ?? 99)); return m; }, [orders]);
  // While a slip is held the lanes keep the order they had, so nothing moves under the pointer. They reorder only when one is chosen and at rest.
  const [held, hold] = useState<string[]>([]), order = (a: BoardDriver, z: BoardDriver) => (lift ? held.indexOf(a.id) - held.indexOf(z.id) : 0) || (pick && !lift && why ? (rank.get(a.id)?.i ?? 999) - (rank.get(z.id)?.i ?? 999) : 0) || Number(z.online) - Number(a.online) || (by.get(z.id)?.length ?? 0) - (by.get(a.id)?.length ?? 0) || a.name.localeCompare(z.name, "ar");
  const on = b.drivers.filter((x) => x.online || by.has(x.id)).sort(order), off = b.drivers.filter((x) => !x.online && !by.has(x.id)), [showOff, setShowOff] = useState(false), lanes = showOff || (pick && !on.length) ? [...on, ...off] : on;
  const down: typeof grab = (e, id, from) => { hold(lanes.map((x) => x.id)); grab(e, id, from); };
  const live = useRef({ lift, over, cancel, wasDrag, liftKeys, setOver, pick, why, lanes, assign, offer, orders }); useEffect(() => { live.current = { lift, over, cancel, wasDrag, liftKeys, setOver, pick, why, lanes, assign, offer, orders }; });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const s = live.current, el = e.target as HTMLElement; if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]") || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      const lift = s.lift; if (lift?.how === "keys") {
        const spots = [QUEUE, ...s.lanes.map((x) => x.id)].filter((x) => x !== lift.from), i = spots.indexOf(s.over ?? "");
        const go = (n: number) => { e.preventDefault(); const to = spots[(n + spots.length) % spots.length]!; s.setOver(to); wall.current?.querySelector(`[data-lane="${to}"]`)?.scrollIntoView({ block: "nearest" }); const r = s.why?.ranked.find((x) => x.driverId === to), no = s.why?.rejected.find((x) => x.driverId === to); say(to === QUEUE ? t({ ar: "الطابور", en: "Queue" }) : `${nameOf(to)}. ${r ? t({ ar: `النتيجة ${r.score}`, en: `Score ${r.score}` }) : no ? no.blockers.map((x) => t(BLOCKERS[x])).join("، ") : ""}`); };
        if (e.key === "ArrowDown" || e.code === "KeyJ") go(i + 1); else if (e.key === "ArrowUp" || e.code === "KeyK") go(i - 1);
        else if (e.key === "Escape") { e.preventDefault(); s.cancel(); say(t({ ar: "أُعيدت إلى مكانها", en: "Put back" })); }
        else if ((e.key === "Enter" || e.key === " ") && s.over) { e.preventDefault(); const to = s.over; s.cancel(); drop(lift.id, lift.from, to); }
        return;
      }
      const slip = el.closest<HTMLElement>("[data-slip]");
      if (e.key === " " && slip?.dataset.free === "true") { e.preventDefault(); const from = slip.dataset.from!, best = s.why?.ranked.find((r) => r.driverId !== from && s.pick?.id === slip.dataset.slip)?.driverId ?? [QUEUE, ...s.lanes.map((x) => x.id)].find((x) => x !== from) ?? null; hold(s.lanes.map((x) => x.id)); s.liftKeys(slip.dataset.slip!, from, best); say(t({ ar: "رُفعت الشحنة. اختر السائق بالسهمين، وEnter للإسناد، وEsc للتراجع.", en: "Lifted. Arrows choose a driver, Enter assigns, Escape puts it back." })); }
      else if (e.key === "Escape" && s.pick) { e.preventDefault(); choose(null); }
      else if (s.pick && e.code === "KeyO" && s.pick.status === "confirmed" && !s.offer.isPending) { e.preventDefault(); s.offer.mutate(s.pick.id); }
      else if (s.pick && /^Digit[1-9]$/.test(e.code) && !e.shiftKey && !s.assign.isPending) { const r = s.why?.ranked[Number(e.code.slice(5)) - 1]; if (r && r.driverId !== s.pick.driverId) { e.preventDefault(); drop(s.pick.id, place(s.pick), r.driverId); } }
    };
    addEventListener("keydown", key); return () => removeEventListener("keydown", key);
  }, [choose, drop, t]); // eslint-disable-line react-hooks/exhaustive-deps

  const tap = useCallback((o: BoardOrder) => { if (!live.current.wasDrag()) choose(live.current.pick?.id === o.id ? null : o.id); }, [choose]), queue = by.get(QUEUE)!, flying = lift && orders.find((o) => o.id === lift!.id);
  return (
    <div ref={wall} className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[19rem_minmax(0,1fr)] xl:grid-cols-[21rem_minmax(0,1fr)]">
      <p aria-live="assertive" className="sr-only">{said}</p>
      <section data-lane={QUEUE} aria-label={t({ ar: "الطابور", en: "Queue" })} className={cn("z-10 min-w-0 bg-bg max-lg:sticky max-lg:top-14 md:max-lg:top-0 lg:sticky lg:top-3", lift && lift.from !== QUEUE && "outline-2 outline-dashed outline-offset-4 outline-carbon", over === QUEUE && "bg-surface")}>
        <h2 className="flex items-baseline gap-3 border-b-2 border-ink pb-1.5 font-display text-[1.1rem] font-bold leading-relaxed">{t({ ar: "الطابور", en: "Queue" })}<span className="print text-[1.6rem] leading-none">{queue.length}</span><span className="ms-auto font-sans text-[.9rem] font-normal text-muted">{t({ ar: "الأقدم أولًا", en: "Oldest first" })}</span></h2>
        {queue.length ? <ul className="flex gap-2 py-2.5 max-lg:overflow-x-auto max-lg:[scrollbar-width:thin] lg:max-h-[calc(100svh-7rem)] lg:flex-col lg:-mx-1.5 lg:overflow-y-auto lg:px-1.5">{queue.map((o) => <li key={o.id} className="max-lg:w-60 max-lg:shrink-0"><Slip o={o} from={QUEUE} on={pick?.id === o.id} gone={lift?.id === o.id} down={down} tap={tap} offered={o.offer ? nameOf(o.offer.driverId) : null} /></li>)}</ul> : <p className="py-5 text-muted">{t({ ar: "الطابور فارغ. كل شحنة هنا لها سائق.", en: "The queue is empty. Every parcel here has a driver." })}</p>}
      </section>
      <section aria-label={t({ ar: "السائقون", en: "Drivers" })} className="min-w-0">
        {pick && <Chosen o={pick} why={why} busy={offer.isPending} onOffer={() => offer.mutate(pick.id)} onClose={() => choose(null)} />}
        <h2 className="flex flex-wrap items-baseline gap-x-3 border-b-2 border-ink pb-1.5 font-display text-[1.1rem] font-bold leading-relaxed">{t({ ar: "السائقون", en: "Drivers" })}<span className="print text-[1.6rem] leading-none"><bdi dir="ltr">{b.drivers.filter((x) => x.online).length}/{b.drivers.length}</bdi></span><span className="font-sans text-[.9rem] font-normal text-muted">{t({ ar: "في الوردية", en: "on shift" })}</span>{pick && why && <span className="ms-auto font-sans text-[.9rem] font-normal text-muted">{t({ ar: "مرتّبون حسب ملاءمتهم للشحنة", en: "Ranked for the chosen parcel" })}</span>}</h2>
        {lanes.length ? <ul className="divide-y divide-line">{lanes.map((x) => <Lane key={x.id} x={x} orders={by.get(x.id) ?? NONE} rank={active ? rank.get(x.id) : undefined} blockers={active ? blocked.get(x.id) : undefined} pick={pick} over={over === x.id} lifted={lift?.id ?? null} target={!!lift && lift.from !== x.id} down={down} tap={tap} busy={assign.isPending} onAssign={(id) => drop(id, place(orders.find((o) => o.id === id)!), x.id)} />)}</ul>
          : <Empty icon="van" title={t({ ar: "لا سائق في الوردية الآن", en: "Nobody is on shift" })} body={t({ ar: "يظهر السائق هنا حين يبدأ ورديته من التطبيق. يمكنك إظهار غير المتصلين والإسناد إليهم يدويًا.", en: "Drivers appear when they start a shift in the app. You can show the rest and assign by hand." })} />}
        {off.length > 0 && <button type="button" aria-expanded={showOff} onClick={() => setShowOff(!showOff)} className="flex min-h-12 w-full items-center gap-2 border-t border-line text-start font-medium text-muted hover:text-ink"><Icon name={showOff ? "up" : "down"} className="size-4" />{showOff ? t({ ar: "أخفِ من هم خارج الوردية", en: "Hide drivers off shift" }) : t({ ar: `أظهر ${count(off.length, "ar", ["سائقًا واحدًا", "سائقين", "سائقين", "سائقًا"], ["", ""])} خارج الوردية`, en: `Show ${count(off.length, "en", ["", "", "", ""], ["driver", "drivers"])} off shift` })}</button>}
      </section>
      {flying && lift?.how === "pointer" && <div ref={ghostRef} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-50 w-60"><div className="-translate-x-1/2 -translate-y-6 -rotate-2 shadow-[0_18px_40px_-16px_rgb(var(--shadow)/.55)]"><SlipFace o={flying} /></div></div>}
      <Confirm open={!!force} onClose={() => setForce(null)} busy={assign.isPending} onYes={() => { if (!force) return; setSent((s) => ({ ...s, [force.o.id]: force.driverId })); assign.mutate({ id: force.o.id, driverId: force.driverId, force: true }); }} title={t({ ar: `إسناد رغم التنبيهات إلى ${force ? nameOf(force.driverId) : ""}؟`, en: `Assign to ${force ? nameOf(force.driverId) : ""} anyway?` })} yes={t({ ar: "أسند رغم ذلك", en: "Assign anyway" })} body={force && <Overrule id={force.o.id} driverId={force.driverId} />} />
    </div>
  );
}
const NONE: BoardOrder[] = [];
function Overrule({ id, driverId }: { id: string; driverId: string }) {
  const { t } = useL(), q = useApi<Explain>(`/ops/orders/${id}/explain`), b = q.data?.rejected.find((x) => x.driverId === driverId)?.blockers;
  return <>{b && <ul className="mb-3 space-y-1.5">{b.map((x) => <li key={x}><Mark tone="warn">{t(BLOCKERS[x])}</Mark></li>)}</ul>}<p className="text-muted">{t({ ar: "يصل السائق إشعار فورًا، ويُسجَّل باسمك أنك تجاوزت هذه التنبيهات.", en: "The driver is notified at once, and the override is recorded under your name." })}</p></>;
}

/* ---------- the parcel being decided ---------- */
function Chosen({ o, why, busy, onOffer, onClose }: { o: BoardOrder; why: Explain | undefined; busy: boolean; onOffer: () => void; onClose: () => void }) {
  const { t, l } = useL(), [open, setOpen] = useState<string | null>(null), shown = why?.offers.find((x) => x.id === open);
  return (
    <div className="mb-5 border-s-4 border-carbon bg-surface px-4 py-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5"><Code className="text-[1.6em]">{o.code}</Code><span className="text-muted">{t(SERVICE_LABELS[o.service])}<Sep />{t(VEHICLE_LABELS[o.vehicle])}<Sep />{kg(o.weightG, l)}</span><span className="text-muted">{km(o.distanceM, l)}</span><span className="ms-auto flex items-center gap-1">{o.status === "confirmed" && <Btn kind="primary" icon="bell" busy={busy} onClick={onOffer} aria-keyshortcuts="O">{t({ ar: "اعرضها على الأفضل", en: "Offer to the best" })}</Btn>}<Btn kind="quiet" href={orderHref(o)}>{t({ ar: "التفاصيل", en: "Details" })}</Btn><IconBtn icon="close" label={t({ ar: "ألغِ التحديد", en: "Clear the choice" })} onClick={onClose} /></span></div>
      <p className="mt-0.5">{o.merchantName} <Icon name="arrow" className="inline size-4 text-muted rtl:-scale-x-100" /> <bdi>{o.addressLine}</bdi><Sep /><City o={o} /></p>
      {!!why?.offers.length && <div className="mt-2.5 border-t border-line pt-2.5"><h3 className="mb-1 text-[.93rem] text-muted">{t({ ar: "عُرضت من قبل على، والأسباب كما سُجّلت وقتها:", en: "Offered before, with the reasons stored at the time:" })}</h3><ul className="flex flex-wrap gap-x-2 gap-y-1">{why.offers.map((x) => <li key={x.id}><button type="button" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)} className={cn("flex min-h-10 items-center gap-2.5 px-2.5 hover:bg-sunk", open === x.id && "bg-sunk")}><Mark tone={OFFER_STATUS[x.status]!.tone}>{cleanName(x.name)}</Mark><span className="text-muted">{t(OFFER_STATUS[x.status]!)}</span><bdi dir="ltr" className="print text-[1.25rem]">{x.score}</bdi></button></li>)}</ul><Fold open={!!shown}>{shown && <div className="pt-2"><Score reasons={shown.reasons} open />{shown.manual && <p className="mt-1.5 text-muted">{t({ ar: "إسناد يدوي", en: "Assigned by hand" })} · <Ago at={shown.at} /></p>}</div>}</Fold></div>}
    </div>
  );
}

/* ---------- lane ---------- */
type LaneProps = { x: BoardDriver; orders: BoardOrder[]; rank?: RankedDriver & { i: number }; blockers?: (keyof typeof BLOCKERS)[]; pick: BoardOrder | null; over: boolean; target: boolean; lifted: string | null; down: ReturnType<typeof useSlipDrag>["down"]; tap: (o: BoardOrder) => void; busy: boolean; onAssign: (id: string) => void };
function Lane({ x, orders, rank, blockers, pick, over, target, lifted, down, tap, busy, onAssign }: LaneProps) {
  const { t, l } = useL(), mine = pick?.driverId === x.id, room = x.cash.limitMinor ? x.cash.heldMinor / x.cash.limitMinor : 0;
  return (
    <motion.li layout="position" transition={{ duration: 0.28, ease: [0.2, 0.8, 0.2, 1] }} data-lane={x.id} className={cn("relative grid grid-cols-[minmax(0,1fr)] gap-x-4 gap-y-2.5 py-3 pe-3 transition-colors sm:grid-cols-[13.5rem_minmax(0,1fr)]", over && (blockers ? "bg-[color-mix(in_srgb,var(--warn)_14%,transparent)]" : "bg-[color-mix(in_srgb,var(--carbon)_12%,transparent)]"), target && !over && "outline-1 -outline-offset-1 outline-dashed outline-line")}>
      <div className={cn("copy-yellow relative flex flex-col gap-0.5 rounded-s-sheet px-3.5 py-2.5", !x.online && "opacity-60")}>
        <div className="flex items-center gap-2"><Icon name={x.vehicle ? VEHICLE_LABELS[x.vehicle].icon : "user"} /><span className="min-w-0 flex-1 truncate font-semibold">{cleanName(x.name)}</span><bdi dir="ltr" className="print text-[1.35rem] leading-none" title={t({ ar: "شحنات معه من الحد", en: "Parcels carried of the limit" })}>{x.active}/{x.maxOrders}</bdi></div>
        <div className="flex items-center justify-between gap-2 text-[.88rem]"><span>{x.online ? t({ ar: "في الوردية", en: "On shift" }) : t({ ar: "خارج الوردية", en: "Off shift" })}</span>{x.cash.heldMinor > 0 && <span className="flex items-center gap-1.5" title={t({ ar: "نقد معه", en: "Cash held" })}><Icon name="cash" className="size-4" /><Money minor={x.cash.heldMinor} currency={x.currency} /></span>}</div>
        {x.cash.heldMinor > 0 && <div className="mt-1 h-1 bg-black/15" aria-hidden="true"><div className="h-full bg-ink" style={{ width: `${Math.min(1, room) * 100}%` }} /></div>}
      </div>
      <div className="min-w-0">
        {(rank || blockers) && <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-2">{rank ? <><span className="flex items-baseline gap-2"><span className="print w-6 text-[1.3rem] text-muted">{rank.i + 1}</span><bdi dir="ltr" className="print text-[2.1rem] leading-none">{rank.score}</bdi></span><div className="min-w-0 flex-1 basis-72"><Score reasons={rank.reasons} /></div></> : <span className="flex flex-1 flex-wrap gap-x-4">{blockers!.map((k) => <Mark key={k} tone="warn">{t(BLOCKERS[k])}</Mark>)}</span>}
          {pick && !mine && <Btn kind={rank?.i === 0 ? "primary" : "line"} disabled={busy || blockers?.includes("unverified")} onClick={() => onAssign(pick.id)}>{rank ? t({ ar: "أسند إليه", en: "Assign" }) : t({ ar: "تجاوز وأسند", en: "Override" })}</Btn>}{mine && <Mark tone="ok">{t({ ar: "معه الآن", en: "Has it now" })}</Mark>}</div>}
        {orders.length ? <ul className="flex flex-wrap gap-2">{orders.map((o) => <li key={o.id} className="w-full min-[420px]:w-[calc(50%-.25rem)] md:w-56"><Slip o={o} from={x.id} on={pick?.id === o.id} gone={lifted === o.id} down={down} tap={tap} offered={null} /></li>)}</ul> : !rank && !blockers && <p className="py-3 text-[.95rem] text-muted">{x.online ? t({ ar: "ينتظر عملًا.", en: "Waiting for work." }) : x.phone ? <>{t({ ar: "اتصل به:", en: "Call:" })} <Tel to={x.phone} /></> : null}{x.online && x.lastSeenAt && <> {t({ ar: "آخر موقع", en: "Last seen" })} <Ago at={x.lastSeenAt} country={x.country} /></>}</p>}
      </div>
      <span className="sr-only">{km(rank?.toPickupM ?? 0, l)}</span>
    </motion.li>
  );
}

/* ---------- slip ---------- */
type SlipProps = { o: BoardOrder; from: string; on: boolean; gone: boolean; down: LaneProps["down"]; tap: (o: BoardOrder) => void; offered: string | null };
const Slip = memo(function Slip({ o, from, on, gone, down, tap, offered }: SlipProps) {
  const { t } = useL(), free = BEFORE_PICKUP.includes(o.status);
  return <button type="button" data-slip={o.id} data-from={from} data-free={free} aria-pressed={free ? on : undefined} aria-keyshortcuts={free ? "Space" : undefined} onPointerDown={free ? (e) => down(e, o.id, from) : undefined} onClick={() => { if (free) tap(o); }} onDragStart={(e) => e.preventDefault()} title={free ? undefined : t({ ar: "استلمها السائق، فلا تُنقل من هنا", en: "Already picked up, so it can't be moved here" })} className={cn("block w-full rounded-sheet text-start", free ? "cursor-grab" : "cursor-default!", gone && "opacity-30", on && "outline-3 outline-offset-2 outline-carbon")}><SlipFace o={o} free={free} offered={offered} /></button>;
});
/** Pink edge: the parcel belongs to a merchant. The grip is where a finger holds it. */
function SlipFace({ o, free = true, offered }: { o: BoardOrder; free?: boolean; offered?: string | null }) {
  const { t } = useL();
  return (
    <span className={cn("flex overflow-hidden rounded-sheet text-ink", free ? "bg-surface" : "bg-[color-mix(in_srgb,var(--surface)_55%,var(--sunk))]")}>
      <span aria-hidden="true" className="w-1.5 shrink-0 bg-pink" />
      <span className="min-w-0 flex-1 px-3 py-2">
        <span className="flex items-center justify-between gap-2"><Code className="text-[1.3em]">{o.code}</Code>{o.codMinor > 0 && <Money minor={o.codMinor} currency={o.currency} className="text-[.92rem]" />}</span>
        <span className="block truncate text-[.93rem]"><bdi>{o.merchantName}</bdi> <span className="text-muted">{t({ ar: "إلى", en: "to" })}</span> <bdi>{o.addressLine}</bdi></span>
        <span className="mt-0.5 flex items-center justify-between gap-2 text-[.88rem] text-muted">{offered ? <Offered to={offered} until={o.offer!.expiresAt} /> : free && !o.driverId ? <span>{t({ ar: "أُنشئت", en: "Created" })} <Ago at={o.createdAt} country={o.country} /></span> : <StatusMark status={o.status} className="text-ink" />}</span>
      </span>
      {free && <span data-grip aria-hidden="true" className="grid w-10 shrink-0 touch-none place-items-center text-muted lg:w-7"><Icon name="grip" /></span>}
    </span>
  );
}
function Offered({ to, until }: { to: string; until: string }) {
  const { t } = useL(), [s, set] = useState<number | null>(null); useEffect(() => { const f = () => set(Math.max(0, Math.ceil((new Date(until).getTime() - Date.now()) / 1000))); f(); const id = setInterval(f, 1000); return () => clearInterval(id); }, [until]);
  return <span className="flex min-w-0 items-center gap-2 font-medium text-carbon"><span className="truncate">{t({ ar: `معروضة على ${to}`, en: `Offered to ${to}` })}</span>{s !== null && <span className="print text-[1.2rem]" role="timer">{s}</span>}</span>;
}
