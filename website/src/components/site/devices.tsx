"use client";
import type { ReactNode } from "react";
import { useScene } from "@/lib/motion";
/** Rows of screens pass each other at different speeds, like parcels on parallel belts. */
export function Drift({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useScene<HTMLDivElement>(({ gsap }, el) => { const dir = document.documentElement.dir === "rtl" ? 1 : -1; gsap.utils.toArray<HTMLElement>("[data-drift]", el).forEach((x) => { const v = Number(x.dataset.drift); gsap.fromTo(x, { yPercent: v }, { yPercent: -v, x: v * 1.4 * dir, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: 0.4 } }); }); });
  return <div ref={ref} className={className}>{children}</div>;
}
