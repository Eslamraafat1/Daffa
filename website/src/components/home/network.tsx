"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { Gate } from "../three/gate";
import type { GlobeStop } from "../three/globe-scene";
export type NetCountry = { slug: string; ar: string; en: string; curAr: string; curEn: string; cur: string; dec: number; tz: string; cities: { ar: string; en: string; at: [number, number] }[]; stop: GlobeStop };
const load = () => import("../three/globe-scene");
export function Network({ countries }: { countries: NetCountry[] }) {
  const l = useLocale(), ar = l === "ar", root = useRef<HTMLElement>(null), [cur, setCur] = useState(0), [now, setNow] = useState<Date | null>(null), [props] = useState(() => ({ stops: countries.map((c) => c.stop), host: "network" }));
  useEffect(() => { setNow(new Date()); const id = setInterval(() => setNow(new Date()), 15_000); return () => clearInterval(id); }, []);
  useEffect(() => { let raf = 0; const f = () => { raf = 0; const r = root.current!.getBoundingClientRect(), p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - innerHeight))); setCur(Math.min(countries.length - 1, Math.floor(p * countries.length + 0.05))); }, on = () => { raf ||= requestAnimationFrame(f); }; f(); addEventListener("scroll", on, { passive: true }); return () => { removeEventListener("scroll", on); cancelAnimationFrame(raf); }; }, [countries.length]);
  const jump = (i: number) => { const r = root.current!.getBoundingClientRect(); scrollTo({ top: r.top + scrollY + ((r.height - innerHeight) * (i + 0.3)) / countries.length, behavior: "smooth" }); };
  return (
    <section ref={root} id="network" aria-labelledby="net-h" className="stage bg-bg" style={{ "--stage": "520svh" } as CSSProperties}>
      <div className="stage-pin still:py-24">
        <Gate load={load} props={props} className="absolute inset-0 still:hidden" />
        <div aria-hidden className="hero-wash absolute inset-0 max-md:hidden still:hidden" /><div aria-hidden className="absolute inset-x-0 bottom-0 h-[62%] bg-[linear-gradient(to_top,var(--bg)_66%,transparent)] md:hidden still:hidden" /><div aria-hidden className="absolute inset-x-0 top-0 h-60 bg-[linear-gradient(to_bottom,var(--bg)_78%,transparent)] md:hidden still:hidden" />
        <div className="wrap relative flex h-full flex-col motion:pointer-events-none motion:pb-24 motion:pt-24">
          <h2 id="net-h" className="display display-3 max-w-[15ch]">{ar ? "نظام واحد من القاهرة إلى مسقط" : "One system, from Cairo to Muscat"}</h2>
          <ol className="motion:relative motion:mt-auto motion:grid motion:md:my-auto still:mt-10 still:grid still:gap-x-10 still:gap-y-12 still:md:grid-cols-2">
            {countries.map((c, i) => (
              <li key={c.slug} aria-current={i === cur ? "step" : undefined} className={cn("motion:[grid-area:1/1] motion:self-end motion:transition-[opacity,translate,visibility] motion:duration-500 motion:md:self-center", i !== cur && "motion:invisible motion:opacity-0", i > cur ? "motion:translate-y-8" : i < cur && "motion:-translate-y-8")}>
                <h3 className="display display-1 text-carbon rtl:leading-[1.2] still:!text-5xl">{ar ? c.ar : c.en}</h3>
                <dl className="mt-3 grid max-w-[27rem] grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-lg md:mt-5 md:text-xl">
                  <dt className="text-muted">{ar ? "الوقت الآن" : "Local time"}</dt><dd className="print text-[1.35em] leading-none" suppressHydrationWarning><bdi dir="ltr">{now ? new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: c.tz }).format(now) : "--:--"}</bdi></dd>
                  <dt className="text-muted">{ar ? "العملة" : "Currency"}</dt><dd className="font-semibold">{ar ? c.curAr : c.curEn}{c.dec === 3 && <span className="font-normal text-muted">{ar ? "، بثلاث خانات عشرية" : ", to three decimals"}</span>}</dd>
                  <dt className="text-muted">{ar ? "المدن" : "Cities"}</dt><dd className="font-semibold">{c.cities.map((x) => (ar ? x.ar : x.en)).join(ar ? "، " : ", ")}</dd>
                </dl>
                <Link href={`/coverage/${c.slug}`} className="link pointer-events-auto mt-4 inline-flex min-h-11 items-center text-lg font-semibold">{ar ? `الشحن في ${c.ar}` : `Shipping in ${c.en}`}</Link>
              </li>))}
          </ol>
          <div role="group" aria-label={ar ? "الدول" : "Countries"} className="pointer-events-auto flex gap-1 max-md:mt-4 still:hidden">{countries.map((c, i) => <button key={c.slug} type="button" onClick={() => jump(i)} aria-label={ar ? c.ar : c.en} aria-pressed={i === cur} className="grid h-11 w-9 place-items-center md:w-12"><span className={cn("block h-1.5 w-full transition-colors", i <= cur ? "bg-carbon" : "bg-line")} /></button>)}</div>
        </div>
      </div>
    </section>
  );
}
