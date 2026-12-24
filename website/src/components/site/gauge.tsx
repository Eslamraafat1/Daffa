"use client";
import { useState } from "react";
import { useLocale } from "next-intl";
import { formatMoney, type Currency } from "@/contract/money";
import { cn, pick, type L } from "@/lib/cn";
export type DrivePay = { code: string; ar: string; en: string; cur: Currency; base: number; km: number; cod: number };
const V: { k: "bike" | "car" | "van"; f: number; t: L }[] = [{ k: "bike", f: 0.85, t: { ar: "دراجة", en: "Bike" } }, { k: "car", f: 1, t: { ar: "سيارة", en: "Car" } }, { k: "van", f: 1.7, t: { ar: "فان", en: "Van" } }];
const MAX = 7 * 30, A0 = -122, A1 = 122, P = (deg: number, r: number) => { const a = ((deg - 90) * Math.PI) / 180; return `${(200 + Math.cos(a) * r).toFixed(2)} ${(200 + Math.sin(a) * r).toFixed(2)}`; };
/** A dashboard dial whose needle is the calculator's answer. The scale is orders a week; the money sits under it. */
export function Gauge({ pays }: { pays: DrivePay[] }) {
  const l = useLocale(), ar = l === "ar", [cc, setCc] = useState(pays[0]!.code), [v, setV] = useState(1), [n, setN] = useState(14), [d, setD] = useState(5), [km, setKm] = useState(8), c = pays.find((x) => x.code === cc)!, each = Math.round((c.base + c.km * km) * V[v]!.f), week = each * n * d, m = (x: number) => formatMoney(x, c.cur, ar ? "ar" : "en"), frac = Math.round(Math.min(1, (n * d) / MAX) * 1e4) / 1e4, deg = Math.round((A0 + (A1 - A0) * frac) * 10) / 10, rng = "h-11 w-full cursor-pointer accent-[#11153A]";
  return (
    <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.15fr_1fr]">
      <div className="relative mx-auto w-full max-w-[640px]"><svg viewBox="0 0 400 322" className="w-full" aria-hidden>
        <path d={`M${P(A0, 178)} A178 178 0 1 1 ${P(A1, 178)}`} fill="none" stroke="#11153A" strokeWidth="22" /><path d={`M${P(A0, 178)} A178 178 0 1 1 ${P(A1, 178)}`} fill="none" stroke="#2536D9" strokeWidth="22" pathLength={1} strokeDasharray={`${frac} 2`} style={{ transition: "stroke-dasharray .7s cubic-bezier(.3,1.4,.5,1)" }} />
        {Array.from({ length: 22 }, (_, i) => { const a = A0 + ((A1 - A0) * i) / 21, big = i % 3 === 0; return <g key={i}><path d={`M${P(a, 158)} L${P(a, big ? 138 : 148)}`} stroke="#11153A" strokeWidth={big ? 5 : 2.5} />{big && <text x={P(a, 119).split(" ")[0]} y={P(a, 119).split(" ")[1]} dy="6" textAnchor="middle" className="print" fontSize="21" fill="#11153A">{Math.round((MAX * i) / 21)}</text>}</g>; })}
        <g style={{ transform: `rotate(${deg}deg)`, transformOrigin: "200px 200px", transition: "transform .8s cubic-bezier(.3,1.5,.45,1)" }}><path d="M193 214 200 44l7 170z" fill="#B3202E" /></g><circle cx="200" cy="200" r="17" fill="#11153A" /><circle cx="200" cy="200" r="6" fill="#FFD43B" /></svg>
        <p className="-mt-[13%] text-center"><span className="block text-sm font-semibold">{ar ? "طلب في الأسبوع" : "orders a week"}</span><output className="block font-display text-[clamp(1.9rem,5vw,3.9rem)] font-extrabold leading-tight" aria-live="polite">{m(week)}</output><span className="block font-medium">{ar ? "تقدير أسبوعك، قبل الوقود والمصاريف" : "your estimated week, before fuel and costs"}</span></p></div>
      <form onSubmit={(e) => e.preventDefault()} className="space-y-4 text-lg font-semibold">
        <label className="block">{ar ? "البلد" : "Country"}<select value={cc} onChange={(e) => setCc(e.target.value)} className="mt-1 block min-h-12 w-full border-b-2 border-ink bg-transparent [&_option]:text-black">{pays.map((x) => <option key={x.code} value={x.code}>{ar ? x.ar : x.en}</option>)}</select></label>
        <fieldset><legend>{ar ? "مركبتك" : "Your vehicle"}</legend><div className="mt-2 grid grid-cols-3 border-2 border-ink">{V.map((x, i) => <label key={x.k} className={cn("grid min-h-12 cursor-pointer place-items-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink", v === i && "bg-ink text-white", i > 0 && "border-s-2 border-ink")}><input type="radio" name="veh" className="sr-only" checked={v === i} onChange={() => setV(i)} />{pick(l, x.t)}</label>)}</div></fieldset>
        {([[ar ? "طلبات في اليوم" : "Orders a day", n, setN, 4, 30], [ar ? "أيام في الأسبوع" : "Days a week", d, setD, 1, 7], [ar ? "متوسط المسافة (كم)" : "Average distance (km)", km, setKm, 2, 25]] as const).map(([t, x, set, a, b]) => <label key={t} className="block"><span className="flex items-baseline justify-between">{t}<b className="print text-3xl">{x}</b></span><input type="range" min={a} max={b} value={x} onChange={(e) => set(+e.target.value)} className={rng} /></label>)}
        <p className="border-t-2 border-dashed border-ink/50 pt-4 text-base font-medium">{ar ? `محاكاة على أجر ${m(each)} للطلب بالقواعد الافتتاحية. ليست وعدًا بدخل، وعدد الطلبات يختلف حسب المدينة والوقت.` : `Simulation at ${m(each)} an order on opening rates. Not a promise of income; order volume varies by city and hour.`}</p>
      </form>
    </div>
  );
}
