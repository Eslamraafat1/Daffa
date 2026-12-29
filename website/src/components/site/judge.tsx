"use client";
import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import { rankDrivers, WEIGHTS, type Blocker, type DispatchDriver, type Reason } from "@/engines/dispatch";
import { cn, pick, type L } from "@/lib/cn";
/** Move the parcel and the real dispatch engine ranks five made-up drivers again, showing every point it gave. */
const W = 800, H = 560, LAT = 30.04, LNG = 31.235, geo = (x: number, y: number) => [LNG + (x - W / 2) * 0.00019, LAT + (H / 2 - y) * 0.00016] as const;
type D = { id: string; n: L; x: number; y: number; next?: [number, number]; d: Partial<DispatchDriver> };
const DRIVERS: D[] = [
  { id: "a", n: { ar: "سائق أ", en: "Driver A" }, x: 130, y: 120, next: [420, 160], d: { activeOrders: 2, reliability: 960, idleMinutes: 4 } },
  { id: "b", n: { ar: "سائق ب", en: "Driver B" }, x: 660, y: 110, d: { activeOrders: 0, reliability: 900, idleMinutes: 48 } },
  { id: "c", n: { ar: "سائق ج", en: "Driver C" }, x: 250, y: 440, d: { activeOrders: 4, reliability: 990, idleMinutes: 2 } },
  { id: "d", n: { ar: "سائق د", en: "Driver D" }, x: 610, y: 430, next: [300, 300], d: { activeOrders: 1, reliability: 780, idleMinutes: 20 } },
  { id: "e", n: { ar: "سائق هـ", en: "Driver E" }, x: 420, y: 330, d: { cashHeldMinor: 2_390_000 } },
];
const all = DRIVERS.map((v): DispatchDriver => ({ id: v.id, position: geo(v.x, v.y), country: "EG", vehicle: "car", capacityKg: 120, loadKg: 10, activeOrders: 0, maxOrders: 6, online: true, verified: true, reliability: 900, idleMinutes: 10, cashHeldMinor: 0, cashLimitMinor: 2_400_000, nextStop: v.next ? geo(...v.next) : null, ...v.d }));
const WHY: Record<Reason["key"], L> = { distance: { ar: "القرب", en: "Distance" }, route_fit: { ar: "على طريقه", en: "On their way" }, load: { ar: "خفّة الحمل", en: "Lighter load" }, reliability: { ar: "الاعتمادية", en: "Reliability" }, fairness: { ar: "دوره في الانتظار", en: "Waiting time" } }, NO: Partial<Record<Blocker, L>> = { cash_limit: { ar: "النقد معه وصل إلى الحدّ", en: "at their cash limit" } }, ORDER: Reason["key"][] = ["distance", "route_fit", "load", "reliability", "fairness"];
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export function Judge() {
  const l = useLocale(), ar = l === "ar", svg = useRef<SVGSVGElement>(null), held = useRef(false), [p, setP] = useState({ x: 470, y: 250 });
  const { ranked, rejected } = rankDrivers({ id: "demo", pickup: geo(p.x, p.y), dropoff: geo(420, 60), weightKg: 2, vehicle: "car", country: "EG", codMinor: 85_000 }, all), best = ranked[0]!, win = DRIVERS.find((d) => d.id === best.driverId)!;
  const move = (e: React.PointerEvent) => { const b = svg.current!.getBoundingClientRect(); setP({ x: clamp(((e.clientX - b.x) / b.width) * W, 30, W - 30), y: clamp(((e.clientY - b.y) / b.height) * H, 30, H - 30) }); };
  const key = (e: React.KeyboardEvent) => { const s = { ArrowLeft: [-24, 0], ArrowRight: [24, 0], ArrowUp: [0, -24], ArrowDown: [0, 24] }[e.key]; if (!s) return; e.preventDefault(); setP((q) => ({ x: clamp(q.x + s[0]!, 30, W - 30), y: clamp(q.y + s[1]!, 30, H - 30) })); };
  return (
    <div className="grid items-stretch gap-6 lg:grid-cols-[1.45fr_1fr]">
      <div className="relative border-2 border-[#11153A] bg-white"><svg ref={svg} viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="group" aria-label={ar ? "خريطة تجريبية بخمسة سائقين وطرد واحد" : "A practice map with five drivers and one parcel"} onPointerDown={(e) => { if (e.pointerType === "touch" && !(e.target as Element).closest("[data-carry]")) { move(e); return; } held.current = true; e.currentTarget.setPointerCapture(e.pointerId); move(e); }} onPointerMove={(e) => held.current && move(e)} onPointerUp={() => { held.current = false; }} onPointerCancel={() => { held.current = false; }}>
        {Array.from({ length: 35 }, (_, i) => <rect key={i} x={14 + (i % 7) * 113} y={14 + Math.floor(i / 7) * 110} width="92" height="88" rx="3" fill="#E7EAF4" />)}
        {DRIVERS.map((d) => d.next && <path key={d.id} d={`M${d.x} ${d.y}L${d.next[0]} ${d.next[1]}`} stroke="#8E9BFF" strokeWidth="5" strokeDasharray="2 13" strokeLinecap="round" />)}
        {ranked.slice(1).map((r) => { const d = DRIVERS.find((x) => x.id === r.driverId)!; return <path key={d.id} d={`M${d.x} ${d.y}L${p.x} ${p.y}`} stroke="#11153A" strokeOpacity=".18" strokeWidth="2.5" />; })}
        <path d={`M${win.x} ${win.y}L${p.x} ${p.y}`} stroke="#2536D9" strokeWidth="9" strokeLinecap="round" />
        {DRIVERS.map((d) => { const r = ranked.find((x) => x.driverId === d.id), top = d.id === best.driverId; return <g key={d.id} transform={`translate(${d.x} ${d.y})`}><circle r={top ? 38 : 29} fill={r ? (top ? "#FFD43B" : "#fff") : "#C9CEE3"} stroke="#11153A" strokeWidth="4" style={{ transition: "r .35s" }} /><text y="8" textAnchor="middle" fontSize="23" fontWeight="800" fill="#11153A" style={{ fontFamily: "var(--f-display)" }}>{r ? Math.round(r.score) : "×"}</text><text y={top ? 64 : 54} textAnchor="middle" fontSize="19" fontWeight="600" fill="#11153A" stroke="#fff" strokeWidth="6" paintOrder="stroke">{pick(l, d.n)}</text></g>; })}
        <g data-carry tabIndex={0} role="button" aria-label={ar ? "الطرد. حرّكه بالأسهم." : "The parcel. Move it with the arrow keys."} onKeyDown={key} transform={`translate(${p.x} ${p.y})`} className="cursor-grab touch-none active:cursor-grabbing"><circle r="46" fill="#2536D9" fillOpacity=".16" className="motion:animate-ping [animation-duration:2.4s]" /><rect x="-27" y="-23" width="54" height="46" rx="4" fill="#D9B27C" stroke="#11153A" strokeWidth="4" /><path d="M-6-23h12v46H-6z" fill="#2536D9" /></g>
      </svg><p className="border-t-2 border-[#11153A] px-4 py-2.5 font-semibold text-[#11153A]">{ar ? "اسحب الطرد إلى أي مكان" : "Drag the parcel anywhere"}</p></div>
      <div className="flex flex-col bg-[#11153A] p-[clamp(1.2rem,2.4vw,2rem)] text-[#EEF0FF]"><p aria-live="polite" className="font-display text-[clamp(1.6rem,2.7vw,2.6rem)] font-extrabold leading-snug">{ar ? "يذهب إلى " : "Goes to "}<span className="text-[#FFD43B]">{pick(l, win.n)}</span></p><p className="text-lg text-[#C9CEEF]">{ar ? `${best.score} من 100` : `${best.score} out of 100`}</p>
        <dl className="mt-6 space-y-4">{ORDER.map((k) => { const r = best.reasons.find((x) => x.key === k)!; return <div key={k} className="grid grid-cols-[1fr_auto] gap-x-4"><dt className="font-semibold">{pick(l, WHY[k])}</dt><dd className="contents"><span className="tabular-nums">{ar ? `${r.points} من ${WEIGHTS[k]}` : `${r.points} of ${WEIGHTS[k]}`}</span><span aria-hidden className="col-span-2 mt-1.5 block h-3.5 bg-white/15" style={{ width: `${(WEIGHTS[k] / 40) * 100}%` }}><i className={cn("block h-full transition-[width] duration-300", k === "distance" ? "bg-[#FFD43B]" : k === "route_fit" ? "bg-[#FFABC4]" : "bg-[#8E9BFF]")} style={{ width: `${r.score * 100}%` }} /></span></dd></div>; })}</dl>
        {rejected.map((r) => <p key={r.driverId} className="mt-auto border-t border-white/25 pt-4 text-[#C9CEEF]">{ar ? "خارج الاختيار: " : "Ruled out: "}{pick(l, DRIVERS.find((d) => d.id === r.driverId)!.n)}{ar ? "، " : ", "}{r.blockers.map((b) => NO[b] && pick(l, NO[b]!)).filter(Boolean).join(ar ? "، " : ", ")}</p>)}
      </div>
    </div>
  );
}
