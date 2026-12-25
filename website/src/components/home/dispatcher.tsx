"use client";
import { useCallback, useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { useLocale } from "next-intl";
import type { DispatchDriver, DispatchOrder } from "@/engines/dispatch";
import type { LngLat } from "@/engines/geo";
import { motionOn } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { play } from "@/lib/sound";
import { Icon } from "../ui/icons";
/* Board space is 100 × 62. One unit is about 150 m, so the real engine works in real metres. */
type Pt = [number, number]; type Order = { id: string; a: Pt; b: Pt; at: number }; type Drv = { id: string; name: { ar: string; en: string }; at: Pt; idle: number; rel: number };
const ORDERS: Order[] = [{ id: "1", a: [22, 20], b: [40, 12], at: 0 }, { id: "2", a: [71, 44], b: [88, 30], at: 0 }, { id: "3", a: [26, 50], b: [14, 27], at: 0 }, { id: "4", a: [62, 16], b: [80, 10], at: 3 }, { id: "5", a: [46, 32], b: [60, 52], at: 6 }, { id: "6", a: [86, 41], b: [66, 32], at: 9 }, { id: "7", a: [12, 40], b: [30, 30], at: 12 }, { id: "8", a: [54, 8], b: [28, 8], at: 15 }, { id: "9", a: [90, 20], b: [66, 54], at: 18 }];
const DRIVERS: Drv[] = [{ id: "a", name: { ar: "ياسر", en: "Yasser" }, at: [12, 12], idle: 22, rel: 960 }, { id: "b", name: { ar: "طارق", en: "Tarek" }, at: [52, 42], idle: 9, rel: 930 }, { id: "c", name: { ar: "حسام", en: "Hossam" }, at: [78, 20], idle: 35, rel: 905 }, { id: "d", name: { ar: "رامي", en: "Rami" }, at: [40, 55], idle: 14, rel: 975 }];
const CAP = 3, TIME = 30, toLL = ([x, y]: Pt): LngLat => [31.2 + x * 0.00156, 30.08 - y * 0.00135];
type Plan = Record<string, string>; type Score = { km: number; served: number; paths: Record<string, Pt[]> };
const engines = () => Promise.all([import("@/engines/dispatch"), import("@/engines/routing"), import("@/engines/geo")]);
/** Both plans are measured by the same route sequencer, so the comparison is fair even when the visitor wins. */
async function measure(plan: Plan): Promise<Score> {
  const [, { sequenceStops, routeLength }, { roadM }] = await engines(); let m = 0; const paths: Score["paths"] = {};
  for (const d of DRIVERS) { const mine = ORDERS.filter((o) => plan[o.id] === d.id), at = new Map<string, Pt>(), stops = sequenceStops(toLL(d.at), mine.flatMap((o) => { at.set(`${o.id}p`, o.a); at.set(`${o.id}d`, o.b); return [{ id: `${o.id}p`, orderId: o.id, kind: "pickup" as const, at: toLL(o.a) }, { id: `${o.id}d`, orderId: o.id, kind: "dropoff" as const, at: toLL(o.b) }]; }), roadM); m += routeLength(toLL(d.at), stops, roadM); paths[d.id] = [d.at, ...stops.map((s) => at.get(s.id)!)]; }
  return { km: m / 1000, served: Object.keys(plan).length, paths };
}
async function enginePlan(): Promise<Plan> {
  const [{ assignBatch }] = await engines(), ds: DispatchDriver[] = DRIVERS.map((d) => ({ id: d.id, position: toLL(d.at), country: "EG", vehicle: "car", capacityKg: 200, loadKg: 0, activeOrders: 0, maxOrders: CAP, online: true, verified: true, reliability: d.rel, idleMinutes: d.idle, cashHeldMinor: 0, cashLimitMinor: 1e9 })), os: DispatchOrder[] = ORDERS.map((o) => ({ id: o.id, pickup: toLL(o.a), dropoff: toLL(o.b), weightKg: 3, vehicle: "bike", country: "EG", codMinor: 0 }));
  return Object.fromEntries(assignBatch(os, ds).flatMap((r) => (r.driverId ? [[r.orderId, r.driverId]] : [])));
}
export function Dispatcher() {
  const l = useLocale(), ar = l === "ar", [phase, setPhase] = useState<"idle" | "play" | "done">("idle"), [left, setLeft] = useState(TIME), [plan, setPlan] = useState<Plan>({}), [sel, setSel] = useState<string | null>(null), [drag, setDrag] = useState<{ id: string; p: Pt } | null>(null), [over, setOver] = useState<string | null>(null), [mine, setMine] = useState<Score | null>(null), [ours, setOurs] = useState<Score | null>(null), [show, setShow] = useState<"mine" | "ours">("mine"), [say, setSay] = useState("");
  const board = useRef<HTMLDivElement>(null), moved = useRef(false), driverBtn = useRef<HTMLButtonElement>(null), go = useRef<HTMLButtonElement>(null), n = (v: number, d = 0) => v.toLocaleString("en", { minimumFractionDigits: d, maximumFractionDigits: d });
  const elapsed = TIME - left, open = ORDERS.filter((o) => (phase === "play" ? o.at <= elapsed : phase === "idle" ? o.at === 0 : true) && !plan[o.id]), load = (d: string) => Object.values(plan).filter((x) => x === d).length;
  const finish = useCallback(async (p: Plan) => { setPhase("done"); setSel(null); setDrag(null); setShow("mine"); setMine(await measure(p)); }, []);
  useEffect(() => { if (phase !== "play") return; const id = setInterval(() => { if (!document.hidden) setLeft((x) => Math.max(0, x - 1)); }, 1000); return () => clearInterval(id); }, [phase]);
  useEffect(() => { if (phase === "play" && (left === 0 || Object.keys(plan).length === ORDERS.length)) { const t = setTimeout(() => void finish(plan), 350); return () => clearTimeout(t); } }, [phase, left, plan, finish]);
  const start = () => { setPlan({}); setLeft(TIME); setMine(null); setOurs(null); setSel(null); setPhase("play"); if (innerWidth < 1024) board.current?.scrollIntoView({ block: "center", behavior: motionOn() ? "smooth" : "auto" }); setSay(ar ? "بدأت الوردية. اختر طلبًا ثم سائقًا." : "Shift started. Pick an order, then a driver."); };
  const give = (o: string, d: string) => { const who = DRIVERS.find((x) => x.id === d)!; if (load(d) >= CAP) { setSay(ar ? `${who.name.ar} ممتلئ. ثلاثة طلبات تكفيه.` : `${who.name.en} is full. Three orders is the limit.`); return; } setPlan((p) => ({ ...p, [o]: d })); setSel(null); play("tick"); setSay(ar ? `الطلب ${n(+o)} مع ${who.name.ar}` : `Order ${o} is with ${who.name.en}`); };
  const pt = (e: { clientX: number; clientY: number }): Pt => { const r = board.current!.getBoundingClientRect(); return [((e.clientX - r.x) / r.width) * 100, ((e.clientY - r.y) / r.height) * 62]; };
  const near = (p: Pt) => { let b: string | null = null, m = 11; for (const d of DRIVERS) { const k = Math.hypot(d.at[0] - p[0], d.at[1] - p[1]); if (k < m && load(d.id) < CAP) { m = k; b = d.id; } } return b; };
  const down = (e: PE, id: string) => { if (phase !== "play") return; e.currentTarget.setPointerCapture(e.pointerId); moved.current = false; setDrag({ id, p: pt(e) }); };
  const move = (e: PE) => { if (!drag) return; const p = pt(e), o = ORDERS.find((x) => x.id === drag.id)!; if (Math.hypot(p[0] - o.a[0], p[1] - o.a[1]) > 2) moved.current = true; setDrag({ id: drag.id, p }); setOver(near(p)); };
  const up = (e: PE) => { if (!drag) return; const d = near(pt(e)); if (moved.current && d) give(drag.id, d); setDrag(null); setOver(null); };
  const reveal = async () => { const s = ours ?? (await measure(await enginePlan())); setOurs(s); setShow("ours"); setSay(ar ? `دفّة: ${n(s.served)} طلبات، ${n(s.km, 1)} كم` : `Daffa: ${s.served} orders, ${n(s.km, 1)} km`); };
  const paths = phase === "done" ? (show === "ours" ? ours : mine)?.paths : undefined, focus = ORDERS.find((o) => o.id === (drag?.id ?? sel)), per = (s: Score) => (s.served ? s.km / s.served : 0), won = mine && ours ? (ours.served > mine.served ? "ours" : mine.served > ours.served ? "mine" : per(ours) < per(mine) - 0.05 ? "ours" : per(mine) < per(ours) - 0.05 ? "mine" : "tie") : null;
  const pos = ([x, y]: Pt) => ({ left: `${x}%`, top: `${(y / 62) * 100}%` });
  return (
    <section id="dispatcher" aria-labelledby="dsp-h" className="bg-[#11153A] text-[#EEF0FF] dark:bg-[#070919]">
      <div className="mx-auto grid max-w-[1720px] max-md:pb-20 lg:min-h-[100svh] lg:grid-cols-[minmax(0,26rem)_1fr]">
        <div className="flex flex-col px-[clamp(1.1rem,4vw,3.2rem)] pb-6 pt-24 lg:pb-16">
          <h2 id="dsp-h" className="display display-3">{ar ? "ثلاثون ثانية وأنت على الدفّة" : "Thirty seconds at the helm"}</h2>
          <p className="mt-3 text-lg text-[#B9BEE4]">{ar ? "وصّل كل طلب بسائق قبل أن ينتهي الوقت. اسحب الطلب إلى السيارة، أو المس الطلب ثم السائق." : "Give every order a driver before the clock runs out. Drag an order onto a car, or tap the order and then the driver."}</p>
          <div className="mt-6 flex items-end gap-6"><p className={cn("print text-[clamp(5.5rem,12vw,10rem)] font-semibold leading-[.8] tabular-nums", left <= 8 && phase === "play" && "text-[#FF8B93]")} dir="ltr" aria-hidden>{String(left).padStart(2, "0")}</p><p className="pb-1 text-[#B9BEE4]"><span className="print block text-3xl text-[#EEF0FF]" dir="ltr">{n(Object.keys(plan).length)}/{n(ORDERS.length)}</span>{ar ? "طلبات وجدت سائقًا" : "orders placed"}</p></div>
          <div className="mt-7 flex flex-wrap gap-3">
            {phase !== "done" && <button ref={go} type="button" className="btn bg-[#FFD43B] text-[#11153A]" onClick={() => (phase === "play" ? void finish(plan) : start())}>{phase === "play" ? (ar ? "أنهِ الوردية" : "End the shift") : (ar ? "ابدأ الوردية" : "Start the shift")}</button>}
            {phase === "done" && <><button type="button" className="btn bg-[#EEF0FF] text-[#1B28A8]" onClick={reveal}><Icon name="route" />{ar ? "دع دفّة تديرها" : "Let Daffa run it"}</button><button type="button" className="btn shadow-[inset_0_0_0_2px_#EEF0FF]" onClick={start}>{ar ? "العب مرة أخرى" : "Play again"}</button></>}
          </div>
          <p aria-live="polite" className="mt-4 min-h-7 text-[#FFD95A]">{say}</p>
          {phase === "done" && mine && (
            <table className="mt-2 w-full border-collapse text-start">
              <caption className="sr-only">{ar ? "مقارنة النتيجتين" : "Both results"}</caption>
              <thead><tr className="border-b-2 border-current/40 [&>*]:py-2 [&>*]:text-start"><td /><th scope="col"><button type="button" onClick={() => setShow("mine")} aria-pressed={show === "mine"} className={cn("min-h-11 font-semibold", show === "mine" && "underline decoration-[#FFD43B] decoration-4 underline-offset-8")}>{ar ? "أنت" : "You"}</button></th><th scope="col">{ours ? <button type="button" onClick={() => setShow("ours")} aria-pressed={show === "ours"} className={cn("min-h-11 font-semibold", show === "ours" && "underline decoration-[#8E9BFF] decoration-4 underline-offset-8")}>{ar ? "دفّة" : "Daffa"}</button> : <span className="opacity-60">{ar ? "دفّة" : "Daffa"}</span>}</th></tr></thead>
              <tbody className="[&_td]:py-2 [&_th]:py-2 [&_th]:text-start [&_th]:font-normal [&_th]:text-[#B9BEE4] [&_tr]:border-b [&_tr]:border-current/20">{([[ar ? "طلبات مُسندة" : "Orders placed", (s: Score) => `${n(s.served)}/${n(ORDERS.length)}`], [ar ? "إجمالي الطريق" : "Total driving", (s: Score) => (ar ? `${n(s.km, 1)} كم` : `${n(s.km, 1)} km`)], [ar ? "لكل طلب" : "Per order", (s: Score) => (s.served ? (ar ? `${n(per(s), 1)} كم` : `${n(per(s), 1)} km`) : "–")]] as [string, (s: Score) => string][]).map(([k, f]) => <tr key={k}><th scope="row">{k}</th><td className="print text-2xl">{f(mine)}</td><td className="print text-2xl">{ours ? f(ours) : "?"}</td></tr>)}</tbody>
            </table>)}
          {won && <p className="mt-4 text-lg font-semibold">{won === "ours" ? (ar ? "الخوارزمية أقصر طريقًا هذه المرة. تخيّلها على ألف طلب." : "The algorithm drove less this time. Now picture a thousand orders.") : won === "mine" ? (ar ? "تفوّقت عليها. قدّم لفريق التشغيل." : "You beat it, fair and square. Our ops team should worry.") : (ar ? "تعادل. أنت موزّع جيد." : "A draw. You have the eye for it.")}</p>}
          <p className="mt-auto pt-6 text-sm text-[#B9BEE4]">{ar ? "محاكاة: الطلبات متخيّلة، والخوارزمية هي نفسها التي توزّع في المنصّة." : "Simulation: the orders are made up, the algorithm is the one that dispatches on the platform."}</p>
        </div>
        <div className="relative max-lg:-order-none lg:border-s-2 lg:border-dashed lg:border-[#EEF0FF]/25">
          <div ref={board} className="relative aspect-[100/62] w-full select-none max-lg:aspect-[100/86] lg:absolute lg:inset-0 lg:aspect-auto lg:h-full" onPointerMove={move} onPointerUp={up} onPointerCancel={() => { setDrag(null); setOver(null); }} data-lenis-prevent={drag ? "" : undefined}>
            <svg viewBox="0 0 100 62" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden>
              <g stroke="#8E9BFF" strokeOpacity=".22" vectorEffect="non-scaling-stroke" fill="none">{[6, 17, 28, 39, 50, 61, 72, 83, 94].map((x) => <path key={x} vectorEffect="non-scaling-stroke" d={`M${x} 0 L${x + (x % 4) - 1.5} 62`} />)}{[7, 16, 25, 34, 43, 52].map((y) => <path key={y} vectorEffect="non-scaling-stroke" d={`M0 ${y} L100 ${y + (y % 3) - 1}`} />)}</g>
              <path d="M0 27C18 22 26 30 41 24S70 24 100 40" fill="none" stroke="#4354F0" strokeOpacity=".42" strokeWidth="16" vectorEffect="non-scaling-stroke" />
              {paths && DRIVERS.map((d, i) => (paths[d.id]?.length ?? 0) > 1 && <polyline key={`${show}${d.id}`} points={paths[d.id]!.map((p) => p.join(",")).join(" ")} fill="none" stroke={show === "ours" ? "#8E9BFF" : "#FFD95A"} strokeWidth="4" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="motion:animate-[lay_1.6s_both_ease-out]" style={{ animationDelay: `${i * 0.12}s` }} />)}
              {phase !== "done" && ORDERS.filter((o) => plan[o.id]).map((o) => { const d = DRIVERS.find((x) => x.id === plan[o.id])!; return <path key={o.id} d={`M${d.at} L${o.a} L${o.b}`} fill="none" stroke="#FFD95A" strokeOpacity=".75" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />; })}
              {focus && <path d={`M${focus.a} L${focus.b}`} fill="none" stroke="#FFABC4" strokeWidth="3" strokeDasharray="7 7" vectorEffect="non-scaling-stroke" />}
              {drag && <path d={`M${ORDERS.find((o) => o.id === drag.id)!.a} L${over ? DRIVERS.find((d) => d.id === over)!.at : drag.p}`} fill="none" stroke="#FFD95A" strokeWidth="4" vectorEffect="non-scaling-stroke" />}
            </svg>
            {focus && <span className="absolute size-5 -translate-x-1/2 -translate-y-1/2 border-4 border-[#FFABC4] bg-[#11153A]" style={pos(focus.b)} aria-hidden />}
            {DRIVERS.map((d, i) => { const k = load(d.id), can = phase === "play" && !!sel && k < CAP; return (
              <button key={d.id} ref={i === 0 ? driverBtn : undefined} type="button" disabled={!can} onClick={() => sel && give(sel, d.id)} aria-label={ar ? `السائق ${d.name.ar}، ${n(k)} من ${n(CAP)}` : `Driver ${d.name.en}, ${k} of ${CAP}`} className={cn("absolute flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 disabled:cursor-default", can && "motion:animate-[nudge_.8s_infinite_alternate_ease-in-out]")} style={pos(d.at)}>
                <span className={cn("grid size-[clamp(2.75rem,5vw,4.25rem)] place-items-center rounded-[3px] bg-[#FFD43B] text-[#11153A] transition-transform", over === d.id && "scale-125", can && "outline-3 outline-offset-4 outline-[#FFD43B]")}><Icon name="car" className="size-[62%]" /></span>
                <span className="flex items-center gap-1.5 bg-[#11153A] px-1.5 text-sm font-semibold dark:bg-[#070919]">{ar ? d.name.ar : d.name.en}<span className="flex gap-0.5">{[0, 1, 2].map((x) => <i key={x} className={cn("size-2 border border-[#FFD43B]", x < k && "bg-[#FFD43B]")} />)}</span></span>
              </button>); })}
            {open.map((o) => <button key={o.id} type="button" disabled={phase !== "play"} aria-pressed={sel === o.id} onPointerDown={(e) => down(e, o.id)} onClick={() => { if (moved.current) { moved.current = false; return; } setSel(sel === o.id ? null : o.id); if (sel !== o.id) { setSay(ar ? `الطلب ${n(+o.id)}: اختر سائقًا` : `Order ${o.id}: choose a driver`); requestAnimationFrame(() => { if (document.activeElement?.matches(":focus-visible")) driverBtn.current?.focus(); }); } }} aria-label={ar ? `الطلب ${n(+o.id)}` : `Order ${o.id}`} className={cn("absolute grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none place-items-center disabled:cursor-default motion:animate-[land_.45s_both_cubic-bezier(.2,1.5,.4,1)]", phase === "play" && "cursor-grab active:cursor-grabbing")} style={pos(drag?.id === o.id ? drag.p : o.a)}><span className={cn("print grid size-9 place-items-center rounded-[2px] bg-[#FFABC4] text-2xl font-semibold text-[#11153A] shadow-[-4px_4px_0_#4354F0]", sel === o.id && "outline-3 outline-offset-3 outline-[#FFABC4]")}>{n(+o.id)}</span></button>)}
            {phase === "idle" && <button type="button" onClick={start} tabIndex={-1} aria-hidden className="absolute inset-0" />}
          </div>
        </div>
      </div>
    </section>
  );
}
