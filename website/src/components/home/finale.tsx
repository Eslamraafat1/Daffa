"use client";
import { useRef, useState, type PointerEvent as PE } from "react";
import { useLocale } from "next-intl";
import { useScene } from "@/lib/motion";
import { play } from "@/lib/sound";
import { cn } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Icon } from "../ui/icons";
const PRESET = "M70 96C96 20 128 10 122 52S84 128 110 118 168 40 186 42 164 112 188 104 226 58 246 62 236 104 258 100 300 66 322 72 330 104 372 92 440 70 520 84";
/* 15 ─ Delivered. The parcel lands, the stamp hits, and the visitor's own signature becomes the way in. */
export function Finale() {
  const l = useLocale(), ar = l === "ar", [ink, setInk] = useState(""), [signed, setSigned] = useState(false), live = useRef(false), box = useRef<SVGSVGElement>(null), pts = useRef(0);
  const ref = useScene<HTMLElement>((_k, el) => {
    let dead = false, stop: (() => void) | undefined; const q = <T extends Element = HTMLElement>(s: string) => el.querySelector<T>(s)!, parcel = q("[data-parcel]"), stamp = q("[data-stamp]"), slip = q("[data-slip]"), drops = [...el.querySelectorAll("[data-ink]")];
    const io = new IntersectionObserver(([e]) => { if (!e?.isIntersecting) return; io.disconnect(); void import("animejs").then(({ createTimeline, stagger }) => { if (dead) return;
      const tl = createTimeline(); tl.set(stamp, { opacity: 0 }, 0).set(drops, { scale: 0 }, 0).add(parcel, { translateY: ["-90vh", "0vh"], rotate: [-16, 0], duration: 780, ease: "inQuad" }, 0).add(parcel, { scaleY: [1, 0.84, 1.05, 1], scaleX: [1, 1.09, 0.98, 1], duration: 520, ease: "outQuad" }, 780)
        .add(stamp, { opacity: [0, 1], scale: [3.4, 1], rotate: [ar ? 14 : -20, ar ? 7 : -9], duration: 210, ease: "inExpo", onComplete: () => play("stamp") }, 1380).add(slip, { translateX: [0, -9, 7, -4, 0], translateY: [0, 11, -4, 2, 0], rotate: [0, -0.5, 0.3, 0], duration: 380, ease: "outQuad" }, 1590).add(drops, { scale: [0, 1], duration: 240, delay: stagger(14), ease: "outExpo" }, 1590);
      stop = () => tl.revert(); }); }, { threshold: 0.35 }); io.observe(slip);
    return () => { dead = true; io.disconnect(); stop?.(); };
  }, { margin: "200px 0px" });
  const pt = (e: PE) => { const r = box.current!.getBoundingClientRect(); return `${(((e.clientX - r.x) / r.width) * 600).toFixed(1)} ${(((e.clientY - r.y) / r.height) * 140).toFixed(1)}`; };
  const down = (e: PE) => { if (signed) return; live.current = true; e.currentTarget.setPointerCapture(e.pointerId); setInk((d) => `${d}M${pt(e)}`); }, move = (e: PE) => { if (!live.current) return; pts.current++; setInk((d) => `${d}L${pt(e)}`); }, up = () => { if (!live.current) return; live.current = false; if (pts.current > 8) { setSigned(true); play("tick"); } };
  return (
    <section ref={ref} id="delivered" aria-labelledby="end-h" className="relative overflow-clip bg-surface pb-32 pt-[clamp(6rem,11vw,10rem)]">
      <div className="wrap grid items-center gap-12 lg:grid-cols-[1.25fr_1fr]">
        <div className="relative min-w-0"><h2 id="end-h" className="font-display text-[clamp(6rem,min(13.2vw,30svh),15rem)] font-black leading-[1.45] ltr:text-[clamp(3.6rem,9.6vw,10rem)] ltr:leading-[.95] ltr:tracking-[-.055em]">{ar ? "وصلت." : "Delivered."}</h2>
          <p className="max-w-[30rem] text-xl md:text-2xl">{ar ? "مررت بها من أول رسالة ضائعة حتى الباب. هكذا يسير كل طلب مع دفّة." : "You carried it from the first lost message to the front door. Every Daffa order goes the same way."}</p></div>
        <div data-slip className="relative bg-bg px-[clamp(1.2rem,3vw,2.6rem)] pb-8 pt-10">
          <div className="flex items-end justify-between gap-4 border-b-2 border-dashed border-ink/30 pb-6">
            <svg data-parcel viewBox="0 0 200 170" className="w-36 md:w-44" style={{ transformOrigin: "50% 100%" }} aria-hidden><path d="M100 4 194 44v82l-94 42L6 126V44z" fill="#D9B27C" /><path d="M100 86 194 44v82l-94 42z" fill="#C39A62" /><path d="m100 4 94 40-94 42L6 44z" fill="#E6C594" /><path d="m46 26 94 41v24l18-8V59L64 18z" fill="#2536D9" /></svg>
            <p className="text-end"><span className="text-muted">{ar ? "اكتملت الرحلة" : "Trip complete"}</span><span className="print block text-6xl font-semibold leading-none md:text-7xl" dir="ltr">100%</span></p>
          </div>
          <div data-stamp className="stamp pointer-events-none absolute end-[7%] top-[28%] z-10 text-carbon" style={{ transform: `rotate(${ar ? 7 : -9}deg)` }} aria-hidden><span className="block border-[6px] border-current px-6 py-2 font-display text-[clamp(1.9rem,4.2vw,3.5rem)] font-black leading-[1.5] outline-2 outline-offset-4 outline-current">{ar ? "تم التسليم" : "DELIVERED"}</span>{Array.from({ length: 12 }, (_, i) => <i key={i} data-ink className="absolute rounded-full bg-current" style={{ width: 3 + ((i * 5) % 8), height: 3 + ((i * 5) % 8), left: `${(i * 37) % 116 - 8}%`, top: i % 2 ? `${-22 - (i % 3) * 9}%` : `${112 + (i % 4) * 7}%` }} />)}</div>
          <div className="relative mt-24">
            <p className="flex items-center justify-between gap-3 font-semibold"><span>{signed ? (ar ? "توقيعك محفوظ على هذه الشاشة فقط." : "Your signature stays on this screen only.") : (ar ? "وقّع بالاستلام" : "Sign for it")}</span>{ink ? <button type="button" className="link min-h-11" onClick={() => { setInk(""); setSigned(false); pts.current = 0; }}>{ar ? "امسح" : "Clear"}</button> : <button type="button" className="link min-h-11" onClick={() => { setInk(PRESET); setSigned(true); play("tick"); }}>{ar ? "وقّع عنّي" : "Sign for me"}</button>}</p>
            <svg ref={box} viewBox="0 0 600 140" preserveAspectRatio="none" className={cn("mt-2 h-36 w-full touch-none bg-surface", !signed && "cursor-crosshair")} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} role="img" aria-label={ar ? "مساحة التوقيع" : "Signature area"}><path d={ink} fill="none" stroke="var(--carbon)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" {...(ink === PRESET ? { pathLength: 1, className: "motion:animate-[trace_1s_both_ease-in-out]" } : {})} /></svg>
            <div className="relative h-16"><Link href="/sign-up" className={cn("absolute inset-x-0 top-0 flex items-center justify-between overflow-hidden bg-carbon px-6 font-display text-xl font-bold text-on-carbon transition-[height] duration-500 ease-[cubic-bezier(.2,.9,.2,1)]", signed ? "h-16" : "h-14")}><span>{signed ? (ar ? "الآن طلبك الحقيقي: افتح حسابك" : "Now a real one: open your account") : (ar ? "افتح حساب متجرك" : "Open your store account")}</span><Icon name="arrow" flip className={cn("size-7 transition-transform duration-500", signed && "ltr:translate-x-1 rtl:-translate-x-1")} /></Link></div>
          </div>
          <p className="mt-6"><Link href="/drivers" className="link inline-flex min-h-11 items-center font-semibold">{ar ? "أو قُد معنا بسيارتك" : "Or drive with us in your own car"}</Link></p>
        </div>
      </div>
    </section>
  );
}
