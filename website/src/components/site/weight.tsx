"use client";
import { useScene } from "@/lib/motion";
/** The font itself gains weight as the visitor scrolls. Words stay whole, so Arabic keeps its joins. */
export function Weight({ lines, label }: { lines: string[]; label: string }) {
  const ref = useScene<HTMLElement>(({ gsap }, el) => { gsap.utils.toArray<HTMLElement>("[data-w]", el).forEach((w) => { gsap.fromTo(w, { "--w": 100 }, { "--w": 900, ease: "none", scrollTrigger: { trigger: w, start: "top 88%", end: "top 38%", scrub: true } }); }); });
  return <section ref={ref} aria-label={label} className="wrap py-[clamp(4rem,10vw,9rem)]">{lines.map((x, i) => <p key={i} data-w className="font-display text-[clamp(2.1rem,6.7vw,7rem)] leading-[1.45] [contain:layout] ltr:leading-[1.12] ltr:tracking-[-.04em]" style={{ fontVariationSettings: '"wght" var(--w,800)' }}>{x}</p>)}</section>;
}
