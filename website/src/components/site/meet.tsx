"use client";
import type { CSSProperties } from "react";
import { useScene } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { Bars } from "../ui/barcode";
export type Beat = { t: string; b: string };
/** Two timelines run towards each other and lock together at the handover. */
export function Meet({ left, right, names, joint }: { left: Beat[]; right: Beat[]; names: [string, string]; joint: { t: string; b: string } }) {
  const n = left.length, ref = useScene<HTMLElement>(({ gsap }, el) => {
    const q = gsap.utils.selector(el), a = q("[data-up]")[0]!, b = q("[data-down]")[0]!, card = q("[data-joint]")[0]!, h = () => el.querySelector<HTMLElement>("[data-win]")!.clientHeight, max = () => a.scrollHeight - h();
    gsap.set(card, { autoAlpha: 0 }); const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true } });
    tl.fromTo(a, { y: 0 }, { y: () => -max(), duration: 1 }, 0).fromTo(b, { y: () => -max() }, { y: 0, duration: 1 }, 0).to([a, b], { opacity: 0.16, duration: 0.1 }, 1).fromTo(card, { autoAlpha: 0, scale: 0.86, rotation: -3 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 0.16, ease: "back.out(1.6)" }, 1.02).to({}, { duration: 0.14 });
  });
  const side = (items: Beat[], name: string, tone: string, attr: object, rev: boolean) => (
    <div className={cn("relative motion:overflow-clip", tone)}><p className="absolute inset-x-0 top-[76px] z-10 px-[clamp(1.1rem,4vw,4rem)] py-2 font-semibold still:static still:pt-8" style={{ background: "inherit" }}>{name}</p>
      <ol {...attr} className={cn("flex flex-col will-change-transform", rev && "motion:flex-col-reverse")}>{items.map((x, i) => <li key={i} className="flex flex-col justify-center px-[clamp(1.1rem,4vw,4rem)] pt-10 motion:h-[100svh] still:py-6"><h3 className="display text-[clamp(1.45rem,3.9vw,3.7rem)]">{x.t}</h3><p className="mt-3 max-w-[27rem] text-[clamp(1rem,1.5vw,1.35rem)] leading-relaxed">{x.b}</p></li>)}</ol></div>);
  return <section ref={ref} className="stage" style={{ "--stage": `${(n + 1) * 90}svh` } as CSSProperties}><div className="stage-pin"><div data-win className="grid h-full grid-cols-2">{side(left, names[0], "copy-pink", { "data-up": "" }, false)}{side(right, names[1], "copy-yellow", { "data-down": "" }, true)}</div>
    <div className="pointer-events-none grid place-items-center px-4 motion:absolute motion:inset-0 still:bg-bg still:py-14"><div data-joint className="w-[min(92vw,40rem)] bg-surface p-[clamp(1.4rem,4vw,3rem)] shadow-[0_40px_80px_-40px_rgb(17_21_58/.7)]"><Bars seed="handover" n={62} className="h-16 w-full" /><h3 className="display display-3 mt-6 text-carbon">{joint.t}</h3><p className="mt-3 text-lg">{joint.b}</p></div></div></div></section>;
}
