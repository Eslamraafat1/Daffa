"use client";
import type { ReactNode } from "react";
import { useScene } from "@/lib/motion";
/** The lower half of the front page starts folded under and opens as it is reached. */
export function Fold({ children }: { children: ReactNode }) {
  const ref = useScene<HTMLDivElement>(({ gsap }, el) => { const p = el.querySelector("[data-half]"), s = el.querySelector("[data-shade]"); const t = { trigger: el, start: "top 92%", end: "top 38%", scrub: 0.4 }; gsap.fromTo(p, { rotateX: -78, transformOrigin: "50% 0%", transformPerspective: 1500 }, { rotateX: 0, ease: "none", scrollTrigger: t }); gsap.fromTo(s, { opacity: 0.55 }, { opacity: 0, ease: "none", scrollTrigger: t }); });
  return <div ref={ref} className="relative"><div data-half className="relative bg-surface">{children}<i data-shade aria-hidden className="pointer-events-none absolute inset-0 bg-[#11153A] opacity-0" /></div></div>;
}
/** Reading progress drawn as a route: one stop for each heading. */
export function Route({ stops, label }: { stops: { id: string; t: string }[]; label: string }) {
  const ref = useScene<HTMLElement>(({ gsap }, el) => { const art = document.getElementById("article"), van = el.querySelector("[data-van]"), line = el.querySelector("[data-line]"), links = gsap.utils.toArray<HTMLElement>("a", el); if (!art) return; const mv = { trigger: art, start: "top 30%", end: "bottom 80%", scrub: 0.2 }; gsap.fromTo(line, { scaleY: 0 }, { scaleY: 1, ease: "none", scrollTrigger: mv }); gsap.fromTo(van, { top: "0%" }, { top: "100%", ease: "none", scrollTrigger: mv }); stops.forEach((s, i) => { const h = document.getElementById(s.id); if (h) gsap.timeline({ scrollTrigger: { trigger: h, start: "top 35%", toggleActions: "play none none reverse" } }).set(links[i]!, { color: "var(--ink)", fontWeight: 700 }); }); }, { margin: "2000px 0px" });
  return <nav ref={ref} aria-label={label} className="relative ps-9"><span aria-hidden className="absolute inset-y-0 start-[7px] w-1 bg-line"><i data-line className="block size-full origin-top bg-carbon still:hidden" /><i data-van className="absolute -start-[7px] top-0 -mt-2 size-[18px] rounded-full border-4 border-[#11153A] bg-yellow still:hidden" /></span><ol className="space-y-1">{stops.map((s) => <li key={s.id}><a href={`#${s.id}`} className="flex min-h-9 items-center py-1 leading-snug text-muted hover:text-ink">{s.t}</a></li>)}</ol></nav>;
}
