"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale } from "next-intl";
import type { Quote } from "@/contract/schemas";
import type { CountryCode } from "@/config/brand";
import { formatMoney } from "@/contract/money";
import { cn } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Rolling } from "../ui/rolling";
export type PriceCity = { id: string; country: CountryCode; ar: string; en: string };
export type PriceCountry = { code: CountryCode; ar: string; en: string; cod: number };
/** The real pricing engine through the API. The first value is computed on the server with the same engine, so the section is never empty. */
export function Price({ countries, cities, first }: { countries: PriceCountry[]; cities: PriceCity[]; first: Quote }) {
  const l = useLocale(), ar = l === "ar", [city, setCity] = useState(cities[0]!.id), [km, setKm] = useState(9), [kg, setKg] = useState(2), [cod, setCod] = useState(true), [q, setQ] = useState(first), [state, setState] = useState<"ok" | "wait" | "bad">("ok"), root = useRef<HTMLElement>(null), seen = useRef(false);
  const c = useMemo(() => cities.find((x) => x.id === city)!, [cities, city]), nation = countries.find((x) => x.code === c.country)!, body = useMemo(() => ({ country: c.country, distanceM: km * 1000, weightG: kg * 1000, codMinor: cod ? nation.cod : 0 }), [c, km, kg, cod, nation]);
  useEffect(() => {
    const ac = new AbortController(); let t: ReturnType<typeof setTimeout>;
    const run = () => { t = setTimeout(async () => { setState("wait"); try { const r = await fetch("/api/v1/quote", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), signal: ac.signal }); if (!r.ok) throw 0; setQ((await r.json()) as Quote); setState("ok"); } catch { if (!ac.signal.aborted) setState("bad"); } }, seen.current ? 160 : 0); };
    if (seen.current) run(); else { const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); run(); seen.current = true; } }, { rootMargin: "300px" }); io.observe(root.current!); return () => { io.disconnect(); clearTimeout(t); ac.abort(); }; }
    return () => { clearTimeout(t); ac.abort(); };
  }, [body]);
  const m = (v: number) => formatMoney(v, q.currency, l as "ar" | "en"), n = (v: number) => v.toLocaleString("en"), pct = (v: number) => Math.round((v / q.priceMinor) * 100), parts = [{ k: "driver", v: q.driverPayoutMinor, t: ar ? "للسائق" : "To the driver", c: "bg-yellow text-on-copy" }, { k: "daffa", v: q.marginMinor, t: ar ? "لدفّة" : "To Daffa", c: "bg-[#2536D9] text-white" }, ...(q.taxMinor ? [{ k: "tax", v: q.taxMinor, t: ar ? "ضريبة" : "Tax", c: "bg-ink text-bg" }] : [])];
  const blank = "border-b-4 border-carbon bg-transparent text-carbon";
  return (
    <section ref={root} id="price" aria-labelledby="price-h" className="bg-surface pb-28 pt-[clamp(5rem,10vw,9rem)] md:pb-40">
      <div className="wrap">
        <h2 id="price-h" className="lead max-w-[34rem] text-ink">{ar ? "السعر مفتوح أمامك: كم تدفع، وكم يأخذ السائق، وكم يبقى لنا." : "The price, opened up: what you pay, what the driver gets and what's left for us."}</h2>
        <p className="mt-7 max-w-[24em] font-display text-[clamp(1.5rem,3.7vw,3.4rem)] font-bold leading-[1.75]">
          {ar ? "شحنة داخل " : "A parcel inside "}
          <label className="relative inline-block"><span className="sr-only">{ar ? "المدينة" : "City"}</span><select value={city} onChange={(e) => setCity(e.target.value)} className={cn(blank, "cursor-pointer appearance-none pe-9 [field-sizing:content] [&_option]:text-base [&_option]:text-black [&_optgroup]:text-base")}>{countries.map((k) => <optgroup key={k.code} label={ar ? k.ar : k.en}>{cities.filter((x) => x.country === k.code).map((x) => <option key={x.id} value={x.id}>{ar ? x.ar : x.en}</option>)}</optgroup>)}</select><svg viewBox="0 0 24 24" className="pointer-events-none absolute end-0 top-1/2 size-7 -translate-y-1/2 text-carbon" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden><path d="M5 9l7 7 7-7" /></svg></label>
          {ar ? "، على بعد " : ", going "}<Dial value={km} set={setKm} min={1} max={40} step={1} label={ar ? "المسافة بالكيلومتر" : "Distance in kilometres"} text={ar ? `${n(km)} كم` : `${km} km`} className={blank} />
          {ar ? "، ووزنها " : ", weighing "}<Dial tail={ar ? "،" : ","} value={kg} set={setKg} min={1} max={25} step={1} label={ar ? "الوزن بالكيلوجرام" : "Weight in kilograms"} text={ar ? `${n(kg)} كجم` : `${kg} kg`} className={blank} />
          {" "}<button type="button" aria-pressed={cod} onClick={() => setCod(!cod)} className={cn(blank, "text-start")}>{cod ? (ar ? `ونحصّل ${m(nation.cod)}` : `collecting ${m(nation.cod)}`) : (ar ? "مدفوعة مسبقًا" : "already paid")}</button>{ar ? "." : "."}
        </p>
        <div className="mt-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
          <p aria-live="polite" className={cn("font-display text-[clamp(3.4rem,14.5vw,14rem)] font-extrabold leading-[1.05] transition-opacity", state === "wait" && "opacity-60")}><span className="sr-only">{m(q.priceMinor)}</span><Rolling text={m(q.priceMinor)} /></p>
          <p className="max-w-[17rem] pb-5 text-muted">{state === "bad" ? <span className="font-semibold text-bad">{ar ? "تعذّر تحديث السعر. حرّك أي قيمة للمحاولة مجددًا." : "Couldn't refresh the price. Change any value to try again."}</span> : ar ? "شامل الضريبة. أسعار افتتاحية من محرّك التسعير نفسه الذي يحاسبك." : "Tax included. Opening prices, from the same engine that bills you."}</p>
        </div>
        <div className="mt-6 flex h-[clamp(5.5rem,11vw,9rem)] gap-1.5" role="img" aria-label={parts.map((p) => `${p.t} ${m(p.v)}`).join("، ")}>
          {parts.map((p) => <div key={p.k} className={cn("relative min-w-[4.6rem] overflow-hidden rounded-sheet transition-[flex-grow] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]", p.c)} style={{ flexGrow: Math.max(1, pct(p.v)), flexBasis: 0 }}><span className="absolute inset-0 flex flex-col justify-between p-3 md:p-4"><span className="flex justify-between gap-2 text-sm font-semibold md:text-lg"><span>{p.t}</span><span className="print max-md:hidden">{n(pct(p.v))}%</span></span><span className="text-[clamp(.95rem,1.9vw,1.7rem)] font-bold leading-tight">{m(p.v)}</span></span></div>)}
        </div>
        <p className="mt-8"><Link href="/pricing" className="btn btn-primary">{ar ? "احسب سعر شحنتك" : "Get a full price"}</Link></p>
      </div>
    </section>
  );
}
/** A number in the sentence that is also a slider: drag sideways, or use the arrow keys. */
function Dial({ tail = "", value, set, min, max, step, label, text, className }: { value: number; set: (v: number) => void; min: number; max: number; step: number; label: string; text: string; className: string; tail?: string }) {
  return <span className="whitespace-nowrap"><span className={cn("relative inline-block cursor-ew-resize whitespace-nowrap has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-carbon", className)}><span aria-hidden>{text}</span><span aria-hidden className="absolute inset-x-0 -bottom-[9px] h-3"><i className="absolute top-0 size-3.5 -translate-y-px bg-carbon" style={{ insetInlineStart: `calc(${((value - min) / (max - min)) * 100}% - 7px)` }} /></span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value)} aria-label={label} aria-valuetext={text} className="absolute -inset-x-3 inset-y-0 h-full w-[calc(100%+1.5rem)] cursor-ew-resize opacity-0" /></span>{tail}</span>;
}
