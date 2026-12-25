"use client";
import type { CSSProperties } from "react";
import { useEffect, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { formatMoney, type Currency } from "@/contract/money";
import { motionOn } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Icon } from "../ui/icons";
export type NightCountry = { code: string; ar: string; en: string; cur: Currency; pay: number };
const NEED = { ar: ["سيارة أو فان أو دراجة بحالة جيدة", "رخصة قيادة ورخصة مركبة ساريتان", "هوية وصورة شخصية", "هاتف بنظام iOS أو أندرويد"], en: ["A car, van or bike in good shape", "A valid driving and vehicle licence", "ID and a portrait photo", "An iPhone or Android phone"] };
/** The dark is only a layer above complete, readable content. Keyboard use, reduced motion or one tap turns every light on. */
export function Night({ countries }: { countries: NightCountry[] }) {
  const l = useLocale(), ar = l === "ar", root = useRef<HTMLElement>(null), dark = useRef<HTMLDivElement>(null), beam = useRef<HTMLDivElement>(null), car = useRef<HTMLDivElement>(null), [lit, setLit] = useState(true), [per, setPer] = useState(14), [days, setDays] = useState(5), [cc, setCc] = useState("EG"), c = countries.find((x) => x.code === cc)!;
  useEffect(() => {
    const el = root.current!; let raf = 0, seen = false, t0 = 0, user = false; const at = { x: 0, y: 0 }, to = { x: 0, y: 0 };
    const begin = () => { if (motionOn()) setLit(false); }, io = new IntersectionObserver(([e]) => { const v = !!e?.isIntersecting; if (v && !seen) { seen = true; const r = el.getBoundingClientRect(); at.x = to.x = r.width / 2; at.y = to.y = r.height * 0.5; begin(); t0 = performance.now(); raf = requestAnimationFrame(tick); } else if (!v) { seen = false; cancelAnimationFrame(raf); } }, { threshold: 0.06 });
    const tick = (t: number) => { const W = el.clientWidth, H = el.clientHeight; if (!user) { const k = (t - t0) / 1000; to.x = W * (0.5 + Math.cos(k * 0.7) * 0.3); to.y = H * (0.36 + Math.sin(k * 1.15) * 0.14); } at.x += (to.x - at.x) * 0.1; at.y += (to.y - at.y) * 0.1;
      const k = car.current!, cx = k.offsetLeft + k.offsetWidth / 2, cy = k.offsetTop + k.offsetHeight * 0.2, a = (Math.atan2(at.y - cy, at.x - cx) * 180) / Math.PI + 90; k.style.rotate = `${Math.max(-68, Math.min(68, a > 180 ? a - 360 : a))}deg`;
      const s = [`${at.x}px`, `${at.y}px`, `${cx}px`, `${cy}px`, `${a}deg`]; for (const e of [dark.current!, beam.current!]) ["--mx", "--my", "--cx", "--cy", "--a"].forEach((n, i) => e.style.setProperty(n, s[i]!)); raf = requestAnimationFrame(tick); };
    const move = (e: PointerEvent) => { user = true; const r = el.getBoundingClientRect(); to.x = e.clientX - r.x; to.y = e.clientY - r.y; }, focus = (e: FocusEvent) => { if ((e.target as Element).matches(":focus-visible")) setLit(true); };
    const sync = () => { if (!motionOn()) setLit(true); };
    io.observe(el); el.addEventListener("pointermove", move, { passive: true }); el.addEventListener("pointerdown", move, { passive: true }); el.addEventListener("focusin", focus); addEventListener("daffa:motion", sync);
    return () => { io.disconnect(); cancelAnimationFrame(raf); el.removeEventListener("pointermove", move); el.removeEventListener("pointerdown", move); el.removeEventListener("focusin", focus); removeEventListener("daffa:motion", sync); };
  }, []);
  const week = c.pay * per * days, m = (v: number) => formatMoney(Math.round(v / 100) * 100, c.cur, ar ? "ar" : "en"), range = "h-11 w-full cursor-pointer accent-[#FFD95A]";
  return (
    <section ref={root} id="drivers" aria-labelledby="night-h" style={{ "--tall-s": "1390px", "--tall-l": "1000px" } as CSSProperties} className="skip-off on-carbon relative isolate overflow-clip bg-[#0B0E24] pb-56 pt-[clamp(6rem,10vw,9rem)] text-[#EEF0FF] md:min-h-[100svh]">
      <div className="wrap grid gap-x-16 gap-y-12 lg:grid-cols-[1.15fr_1fr]">
        <div><h2 id="night-h" className="display display-1 text-[#FFD95A]">{ar ? "الليل شغل أيضًا." : "Nights pay too."}</h2><p className="mt-6 max-w-[30rem] text-xl text-[#D4D8F5]">{ar ? "افتح التطبيق متى شئت، واقبل ما يناسب طريقك، وأغلقه متى تعبت. ربح كل طلب ظاهر قبل أن تقول نعم." : "Go online when it suits you, take what fits your route, stop when you're tired. Every order shows its pay before you say yes."}</p>
          <ul className="mt-8 max-w-[32rem] border-t-2 border-dashed border-current/30 text-lg font-semibold">{(ar ? NEED.ar : NEED.en).map((x) => <li key={x} className="flex items-center gap-3 border-b-2 border-dashed border-current/30 py-3"><Icon name="check" className="size-5 text-[#FFD95A]" />{x}</li>)}</ul></div>
        <form className="self-start border-2 border-[#FFD95A] p-[clamp(1.2rem,2.6vw,2.4rem)]" onSubmit={(e) => e.preventDefault()}>
          <label className="block text-lg font-semibold">{ar ? "أين تقود؟" : "Where do you drive?"}<select value={cc} onChange={(e) => setCc(e.target.value)} className="mt-2 block min-h-12 w-full border-b-2 border-current bg-[#0B0E24] text-lg">{countries.map((x) => <option key={x.code} value={x.code}>{ar ? x.ar : x.en}</option>)}</select></label>
          <label className="mt-6 block text-lg font-semibold"><span className="flex justify-between">{ar ? "طلبات في اليوم" : "Orders a day"}<b className="print text-3xl text-[#FFD95A]">{per}</b></span><input type="range" min={4} max={30} value={per} onChange={(e) => setPer(+e.target.value)} className={range} /></label>
          <label className="mt-2 block text-lg font-semibold"><span className="flex justify-between">{ar ? "أيام في الأسبوع" : "Days a week"}<b className="print text-3xl text-[#FFD95A]">{days}</b></span><input type="range" min={1} max={7} value={days} onChange={(e) => setDays(+e.target.value)} className={range} /></label>
          <p className="mt-4 border-t-2 border-dashed border-current/40 pt-5 text-lg">{ar ? "تقدير أسبوعك" : "Your week, estimated"}<output className="mt-1 block font-display text-[clamp(2.3rem,4.8vw,4.2rem)] font-extrabold leading-tight text-[#FFD95A]">{m(week)}</output></p>
          <p className="mt-2 text-sm text-[#B9BEE4]">{ar ? `محاكاة على ${m(c.pay)} للطلب بسيارة لمسافة 8 كم، قبل الوقود والمصاريف. ليست وعدًا بدخل.` : `Simulation at ${m(c.pay)} an order by car over 8 km, before fuel and costs. Not a promise of income.`}</p>
          <Link href="/drivers" className="btn mt-6 w-full bg-[#FFD95A] text-[#11153A]">{ar ? "قدّم كسائق" : "Apply to drive"}</Link>
        </form>
      </div>
      <div ref={beam} aria-hidden className={cn("pointer-events-none absolute inset-0 z-10 bg-[conic-gradient(from_calc(var(--a)-26deg)_at_var(--cx)_var(--cy),transparent_0deg,#ffe9a81f_9deg,#ffe9a833_26deg,#ffe9a81f_43deg,transparent_52deg)] transition-opacity duration-500", lit && "opacity-0")} />
      <div ref={dark} aria-hidden className={cn("night-dark pointer-events-none absolute inset-0 z-20 bg-[#04050F] transition-opacity duration-700", lit && "opacity-0")} />
      <div ref={car} aria-hidden className="absolute bottom-10 start-[82%] z-30 -ms-9 md:start-1/2 w-[4.5rem] still:hidden"><svg viewBox="0 0 72 130"><rect x="4" y="3" width="64" height="124" rx="14" fill="#FFD43B" /><path d="M12 38c14-8 34-8 48 0l-5 18H17zM17 94h38l4 14c-14 6-32 6-46 0z" fill="#11153A" /><path d="M9 8h14v8H9zM49 8h14v8H49z" fill="#FFF7DC" /><path d="M10 116h12v6H10zM50 116h12v6H50z" fill="#FF8B93" /></svg></div>
      <button type="button" onClick={() => setLit(!lit)} aria-pressed={lit} className="btn absolute bottom-24 start-[clamp(1.1rem,4vw,4rem)] z-30 bg-[#EEF0FF] text-[#11153A] md:bottom-8 still:hidden"><Icon name={lit ? "moon" : "sun"} />{lit ? (ar ? "أطفئ الأنوار" : "Lights off") : (ar ? "أضئ الطريق كله" : "Light the whole road")}</button>
    </section>
  );
}
