"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { cn, pick, type L } from "@/lib/cn";
import { Gate } from "../three/gate";
const load = () => import("../three/container-scene");
/** Screens captured from the real operations dashboard by scripts/capture-ui.ts. */
export const LAYERS: { k: string; t: L; b: L }[] = [
  { k: "intake", t: { ar: "الاستقبال", en: "Intake" }, b: { ar: "طلب من نموذج أو ملف أو متجر، كلها تدخل من باب واحد وتُفحص قبل أن تُقبل.", en: "By form, file or store, every order comes in through one door and is checked before it's accepted." } },
  { k: "sorting", t: { ar: "الفرز", en: "Sorting" }, b: { ar: "الخريطة مقسّمة إلى مناطق. موقع التسليم يحدّد المنطقة، والمنطقة تحدّد السعر.", en: "The map is cut into zones. Where it's going sets the zone, and the zone sets the price." } },
  { k: "dispatch", t: { ar: "التوزيع", en: "Dispatch" }, b: { ar: "الطلب في عمود والسائق في عمود. النظام يقترح، والموزّع يستطيع أن يسحب ويغيّر.", en: "Orders on one side, drivers on the other. The system proposes; a dispatcher can drag and change it." } },
  { k: "tracking", t: { ar: "المتابعة", en: "Tracking" }, b: { ar: "كل سائق متصل على خريطة حيّة، وكل طلب متأخر يرفع يده قبل أن يتصل العميل.", en: "Every online driver on a live map, and late orders raise their hand before the customer calls." } },
  { k: "settlement", t: { ar: "التسوية", en: "Settlement" }, b: { ar: "النقد الذي ورّده السائق أمام الطلبات التي حصّلها. الفرق يظهر في اليوم نفسه.", en: "The cash a driver hands in, beside the orders it came from. Any gap shows the same day." } },
];
export function Container() {
  const l = useLocale(), ar = l === "ar", root = useRef<HTMLElement>(null), [cur, setCur] = useState(-1), src = LAYERS.map((x) => `/captures/ops-${x.k}-${l}.webp`), [props] = useState(() => ({ images: src, host: "container" }));
  useEffect(() => { let raf = 0; const f = () => { raf = 0; const r = root.current!.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); setCur(p < 0.16 ? -1 : Math.min(4, Math.round(Math.max(0, (p - 0.24) / 0.72) * 4 - 0.12))); }, on = () => { raf ||= requestAnimationFrame(f); }; f(); addEventListener("scroll", on, { passive: true }); return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); }; }, []);
  return (
    <section ref={root} id="container" aria-labelledby="con-h" className="stage bg-sunk" style={{ "--stage": "520svh" } as CSSProperties}>
      <div className="stage-pin still:py-24">
        <Gate load={load} props={props} className="absolute inset-0 still:hidden" />
        <div className="wrap relative flex h-full flex-col motion:pointer-events-none motion:pb-10 motion:pt-24 md:motion:justify-center md:motion:pb-0">
          <h2 id="con-h" className={cn("display display-2 max-w-[11ch] motion:transition-[opacity,translate] motion:duration-500 motion:md:absolute", cur >= 0 && "motion:-translate-y-10 motion:opacity-0")}>{ar ? "افتحها، وانظر من يديرها" : "Open it. See who runs it."}</h2>
          <ol className="motion:relative motion:mt-auto motion:grid motion:md:mt-0 still:mt-12 still:grid still:gap-x-12 still:gap-y-14 still:md:grid-cols-2">{LAYERS.map((x, i) => <li key={x.k} className={cn("max-w-[25rem] motion:[grid-area:1/1] motion:self-end motion:transition-[opacity,translate,visibility] motion:duration-500 motion:md:self-center still:max-w-none", i !== cur && "motion:invisible motion:opacity-0", i > cur ? "motion:translate-y-12" : i < cur && "motion:-translate-y-12")}>
            {/* eslint-disable-next-line @next/next/no-img-element -- shown only in the still version; lazy and already optimised */}
            <img src={src[i]} alt={ar ? `شاشة ${x.t.ar} في لوحة التشغيل` : `${x.t.en} screen in the operations dashboard`} width={1440} height={900} loading="lazy" className="mb-5 w-full border-2 border-ink motion:hidden" /><h3 className="display display-2 text-carbon">{pick(l, x.t)}</h3><p className="mt-3 text-lg md:text-xl">{pick(l, x.b)}</p></li>)}</ol>
        </div>
        <p className="wrap absolute inset-x-0 bottom-6 flex flex-wrap justify-between gap-x-8 text-sm text-muted max-md:hidden still:static still:mt-10 still:flex"><span>{ar ? "محاكاة: شاشات حقيقية من لوحة التشغيل ببيانات تجريبية" : "Simulation: real operations screens with demo data"}</span><Link href="/platform" className="link font-semibold text-ink">{ar ? "جولة في المنصّة" : "Tour the platform"}</Link></p>
      </div>
    </section>
  );
}
