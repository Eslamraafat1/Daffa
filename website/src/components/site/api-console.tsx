"use client";
import { useRef, useState } from "react";
import { useLocale } from "next-intl";
import type { Quote } from "@/contract/schemas";
import { formatMoney } from "@/contract/money";
import { cn, pick, type L } from "@/lib/cn";
import { play } from "@/lib/sound";
import { signal } from "@/three/signal";
import { Bars } from "../ui/barcode";
const VH: [string, L, number][] = [["bike", { ar: "دراجة", en: "Bike" }, 20], ["car", { ar: "سيارة", en: "Car" }, 60], ["van", { ar: "فان", en: "Van" }, 400]];
type Answer = { status: number; ms: number; text: string; q?: Quote };
/** Not a recording: the button calls the public price endpoint and shows exactly what came back, with how long it took. */
export function ApiConsole({ countries, base }: { countries: { code: string; t: L }[]; base: string }) {
  const l = useLocale(), ar = l === "ar", [cc, setCc] = useState("EG"), [vh, setVh] = useState(1), [km, setKm] = useState(12), [kg, setKg] = useState(2), [res, setRes] = useState<Answer | null>(null), [busy, setBusy] = useState(false), [done, setDone] = useState(false), ref = useRef<HTMLPreElement>(null);
  const V = VH[vh]!, w = Math.min(kg, V[2]), body = { country: cc, service: "same_day", vehicle: V[0], distanceM: km * 1000, weightG: w * 1000, zoneTier: 1, codMinor: 0 }, m = (v: number) => formatMoney(v, res!.q!.currency, ar ? "ar" : "en");
  const send = async () => {
    if (busy) return; setBusy(true); signal.wire++; play("tick"); const t = performance.now(); let a: Answer;
    try { const r = await fetch("/api/v1/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }), j = (await r.json()) as Quote; a = { status: r.status, ms: Math.round(performance.now() - t), text: JSON.stringify(j, null, 2), q: r.ok ? j : undefined }; } catch { a = { status: 0, ms: Math.round(performance.now() - t), text: ar ? "لم يصل الطلب. تحقّق من الاتصال ثم أعد الإرسال." : "The request didn't get through. Check your connection and send it again." }; }
    signal.reply++; setRes(a); setBusy(false); play("print"); requestAnimationFrame(() => ref.current?.scrollTo({ top: 0 }));
  };
  const copy = async () => { await navigator.clipboard.writeText(`curl -X POST ${base}/api/v1/quote -H "content-type: application/json" -d '${JSON.stringify(body)}'`); setDone(true); setTimeout(() => setDone(false), 1600); };
  const line = (k: string, v: string | number, last = false) => <span key={k} className="block ps-5"><span className="text-[#8E9BFF]">&quot;{k}&quot;</span>: <b key={String(v)} className={cn("api-val font-semibold", typeof v === "number" ? "text-[#FFD95A]" : "text-[#FF9DBB]")}>{typeof v === "number" ? v : `"${v}"`}</b>{!last && ","}</span>, rng = "h-11 w-full cursor-pointer accent-[#FFD43B]", keys = Object.entries(body);
  return (
    <div className="grid bg-[#0B0E24] text-[#EEF0FF] shadow-[0_40px_80px_-40px_rgb(17_21_58/.8)] lg:grid-cols-[1fr_1.05fr_1.05fr]">
      <form onSubmit={(e) => { e.preventDefault(); void send(); }} className="space-y-4 bg-[#141936] p-[clamp(1.2rem,2.2vw,2rem)]">
        <label className="block font-semibold">{ar ? "البلد" : "Country"}<select value={cc} onChange={(e) => setCc(e.target.value)} className="mt-1.5 h-12 w-full border-2 border-[#8E9BFF] bg-[#0B0E24] px-3 text-[#EEF0FF]">{countries.map((c) => <option key={c.code} value={c.code}>{pick(l, c.t)}</option>)}</select></label>
        <fieldset><legend className="font-semibold">{ar ? "المركبة" : "Vehicle"}</legend><div className="mt-1.5 grid grid-cols-3 gap-px bg-[#8E9BFF] p-px">{VH.map((x, i) => <label key={x[0]} className={cn("grid min-h-11 cursor-pointer place-items-center font-semibold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#FFD43B]", vh === i ? "bg-[#FFD43B] text-[#11153A]" : "bg-[#0B0E24] hover:bg-[#1F2650]")}><input type="radio" name="api-vehicle" className="sr-only" checked={vh === i} onChange={() => setVh(i)} />{pick(l, x[1])}</label>)}</div></fieldset>
        <label className="block font-semibold"><span className="flex justify-between">{ar ? "المسافة" : "Distance"}<b className="tabular-nums">{km} {ar ? "كم" : "km"}</b></span><input type="range" min={1} max={60} value={km} onChange={(e) => setKm(+e.target.value)} className={rng} /></label>
        <label className="block font-semibold"><span className="flex justify-between">{ar ? "الوزن" : "Weight"}<b className="tabular-nums">{w} {ar ? "كجم" : "kg"}</b></span><input type="range" min={1} max={V[2]} value={w} onChange={(e) => setKg(+e.target.value)} className={rng} /></label>
        <button type="submit" aria-disabled={busy} className="btn w-full justify-center bg-[#FFD43B] text-lg text-[#11153A] hover:bg-white">{busy ? (ar ? "على السلك…" : "On the wire…") : ar ? "أرسل الطلب الآن" : "Send it for real"}</button>
      </form>
      <div className="min-w-0 border-[#2C3360] p-[clamp(1.2rem,2.2vw,2rem)] max-lg:border-y-2 lg:border-x-2"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{ar ? "ما نرسله" : "What we send"}</h3><button type="button" onClick={() => void copy()} className="min-h-11 px-3 font-semibold text-[#FFD95A] underline underline-offset-4 hover:text-white">{done ? (ar ? "نُسخ" : "Copied") : ar ? "انسخ curl" : "Copy curl"}</button></div>
        <pre dir="ltr" tabIndex={0} aria-label={ar ? "نص الطلب" : "Request"} className="mt-3 overflow-x-auto font-mono text-[.95rem] leading-loose"><code><b className="text-[#FFD95A]">POST</b> /api/v1/quote{"\n"}{"{"}{keys.map(([k, v], i) => line(k, v, i === keys.length - 1))}{"}"}</code></pre></div>
      <div className="flex min-w-0 flex-col p-[clamp(1.2rem,2.2vw,2rem)]" aria-live="polite"><h3 className="flex min-h-11 items-center justify-between font-semibold">{ar ? "ما يعود" : "What comes back"}{res && <span dir="ltr" className="tabular-nums"><b className={res.q ? "text-[#5FD6A2]" : "text-[#FF8B93]"}>{res.status || "—"}</b> <span className="text-[#A4A9D0]">{res.ms} ms</span></span>}</h3>
        {res ? <>{res.q && <div key={res.ms + res.text.length} className="perf-b mt-3 bg-white px-5 pb-8 pt-4 text-[#11153A] motion:animate-[print_.7s_cubic-bezier(.3,.1,.3,1)]"><p className="font-display text-[clamp(1.9rem,3vw,2.8rem)] font-extrabold leading-tight">{m(res.q.priceMinor)}</p><p className="mt-1 text-sm">{ar ? `منها ${m(res.q.driverPayoutMinor)} للسائق` : `${m(res.q.driverPayoutMinor)} of it goes to the driver`}</p><Bars seed={res.text} className="mt-3 h-8 w-full" /></div>}<pre ref={ref} dir="ltr" tabIndex={0} aria-label={ar ? "نص الرد" : "Response"} className="mt-4 max-h-52 overflow-auto font-mono text-sm leading-relaxed text-[#C9CEEF]"><code>{res.text}</code></pre></> : <p className="my-auto py-8 text-lg text-[#C9CEEF]">{ar ? "اضغط الزر. الطلب حقيقي، والسعر من المحرّك نفسه الذي يسعّر شحناتك." : "Press the button. The request is real, and the price comes from the engine that prices your parcels."}</p>}</div>
    </div>
  );
}
/** Code you can take with you. */
export function CopyCode({ text, label }: { text: string; label: string }) {
  const ar = useLocale() === "ar", [done, setDone] = useState(false);
  return <div className="unfold relative bg-[#0B0E24] text-[#EEF0FF]"><div className="flex items-center justify-between border-b border-[#2C3360] ps-5"><span dir="ltr" className="font-mono text-sm text-[#A4A9D0]">{label}</span><button type="button" onClick={async () => { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1600); }} className="min-h-11 px-5 font-semibold text-[#FFD95A] hover:bg-[#1F2650]">{done ? (ar ? "نُسخ" : "Copied") : ar ? "انسخ" : "Copy"}</button></div><pre dir="ltr" tabIndex={0} aria-label={label} className="overflow-x-auto p-5 text-[.93rem] leading-relaxed"><code>{text}</code></pre></div>;
}
