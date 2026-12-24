"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "next-intl";
import { SERVICES_INDEX } from "@/config/services-index";
import images from "@/content/images.json";
import { Link } from "@/i18n/routing";
import { cn, pick } from "@/lib/cn";
import { Gate } from "../three/gate";
import { Icon } from "../ui/icons";
const load = () => import("../three/index-scene"), src = (k: string) => `/_next/image?url=${encodeURIComponent((images as Record<string, { src: string }>)[k]!.src)}&w=828&q=60`;
/** A typographic index. With a mouse or keyboard the image chases the pointer; on touch the row nearest the centre opens. */
export function Services({ pictures }: { pictures: ReactNode[] }) {
  const l = useLocale(), ar = l === "ar", list = useRef<HTMLUListElement>(null), [open, setOpen] = useState(-1), [fine, setFine] = useState(false), [props] = useState(() => ({ images: SERVICES_INDEX.map((s) => src(s.slug)), host: "services" }));
  useEffect(() => {
    const mq = matchMedia("(hover:hover) and (pointer:fine)"), rows = [...list.current!.children] as HTMLElement[]; let raf = 0;
    const f = () => { raf = 0; let b = -1, m = innerHeight * 0.42; rows.forEach((r, i) => { const q = r.getBoundingClientRect(), d = Math.abs(q.top + q.height / 2 - innerHeight * 0.46); if (d < m) { m = d; b = i; } }); setOpen(b); }, on = () => { raf ||= requestAnimationFrame(f); };
    const sync = () => { setFine(mq.matches); removeEventListener("scroll", on); if (mq.matches) setOpen(-1); else { addEventListener("scroll", on, { passive: true }); f(); } }; sync(); mq.addEventListener("change", sync); return () => { mq.removeEventListener("change", sync); removeEventListener("scroll", on); cancelAnimationFrame(raf); };
  }, []);
  return (
    <section id="services" aria-labelledby="svc-h" className="relative bg-bg pb-[clamp(5rem,9vw,9rem)] pt-[clamp(5rem,9vw,8rem)]">
      {fine && <Gate load={load} props={props} className="pointer-events-none absolute inset-0 z-20" />}
      <div className="wrap">
        <div className="mb-8 flex items-baseline justify-between gap-6"><h2 id="svc-h" className="font-display text-xl font-bold md:text-2xl">{ar ? "ستّ طرق للشحن" : "Six ways to ship"}</h2><Link href="/services" className="link inline-flex min-h-11 items-center font-semibold">{ar ? "قارن بينها" : "Compare them"}</Link></div>
        <ul ref={list} className="group/l border-t-2 border-ink">
          {SERVICES_INDEX.map((s, i) => (
            <li key={s.slug} data-svc={i} className="border-b-2 border-ink">
              <Link href={`/services/${s.slug}`} className={cn("group relative grid items-center gap-x-8 py-3 rtl:pb-7 transition-colors duration-300 pointer-fine:hover:text-carbon pointer-fine:focus-visible:text-carbon md:grid-cols-[1fr_16rem_auto] pointer-coarse:overflow-hidden pointer-coarse:min-h-[13rem] pointer-coarse:content-end")}>
                <span aria-hidden className={cn("absolute inset-0 hidden transition-[clip-path] duration-700 ease-[cubic-bezier(.7,0,.2,1)] pointer-coarse:block [&_img]:size-full [&_img]:object-cover", open === i ? "[clip-path:inset(0)]" : "[clip-path:inset(0_0_100%_0)]")}>{pictures[i]}<i className="absolute inset-0 bg-[linear-gradient(to_top,#11153Ae6,#11153A00_78%)]" /></span>
                <span className={cn("relative font-display text-[clamp(2.1rem,7.2vw,7.4rem)] font-extrabold leading-[1.62] transition-colors duration-500 ltr:leading-[1.06] ltr:tracking-[-.045em]", open === i && "pointer-coarse:text-white")}>{pick(l, s.name)}</span>
                <span className={cn("relative text-lg leading-snug text-muted transition-colors duration-500", open === i && "pointer-coarse:text-white")}>{pick(l, s.short)}</span>
                <Icon name="arrow" flip className="relative size-9 transition-transform duration-300 group-hover:translate-x-2 max-md:hidden rtl:group-hover:-translate-x-2" />
              </Link>
            </li>))}
        </ul>
      </div>
    </section>
  );
}
