"use client";
import type { CSSProperties, ReactNode } from "react";
import { useScene } from "@/lib/motion";
/* Twelve goods in the site's flat paper style, drawn on one 100 × 120 cell, standing on y = 120. */
const GOODS = [
  <><path d="M30 120V62q0-10 8-14V30h24v18q8 4 8 14v58z" fill="#2536D9" /><path d="M36 20h28v10H36z" fill="#11153A" /><path d="M30 78h40v22H30z" fill="#F3F5FA" /></>, <><path d="M12 120V54h76v66z" fill="#FFD43B" /><path d="M8 40h84v18H8z" fill="#11153A" /><path d="M44 40h12v80H44z" fill="#fff" /></>, <><path d="M18 120h12V28H18z" fill="#2536D9" /><path d="M32 120h16V16H32z" fill="#fff" /><path d="M50 120h11V36H50z" fill="#11153A" /><path d="m64 120-6-86 14-2 9 88z" fill="#FFD43B" /></>, <><path d="M22 120 12 66h76l-10 54z" fill="#fff" /><path d="M50 66C30 60 28 34 34 18c10 8 14 22 16 34 2-14 8-28 20-32 4 18-2 38-20 46z" fill="#4C6B4F" /></>, <><path d="M8 120V92q22-6 34-34l20 22q12 12 30 14v26z" fill="#11153A" /><path d="M8 110h84v10H8z" fill="#fff" /></>, <><path d="M24 120V58h52v62z" fill="#fff" /><path d="M76 72h12q6 0 6 8v12q0 8-6 8H76v-9h9V81h-9z" fill="#fff" /><path d="M24 80h52v14H24z" fill="#2536D9" /></>,
  <><path d="M16 120 22 48h56l6 72z" fill="#2536D9" /><path d="M36 60V38a14 14 0 0 1 28 0v22" fill="none" stroke="#11153A" strokeWidth="6" /></>, <><circle cx="50" cy="78" r="40" fill="#fff" /><circle cx="50" cy="78" r="30" fill="#FFD43B" /><path d="M50 58v20l14 9" fill="none" stroke="#11153A" strokeWidth="6" /></>, <><path d="M30 120h40l4-12H26z" fill="#11153A" /><path d="M47 108V60h6v48z" fill="#11153A" /><path d="M22 64 34 20h32l12 44z" fill="#FFD43B" /></>, <><path d="M14 120V70h72v50z" fill="#fff" /><path d="M14 84h72v10H14z" fill="#2536D9" /><path d="M20 70V44h60v26z" fill="#11153A" /></>, <><path d="M34 120V40l-10-16h52L66 40v80z" fill="#fff" /><path d="M34 66h32v34H34z" fill="#11153A" /></>, <><path d="M10 120V86h80v34z" fill="#2536D9" /><path d="M16 86V56h68v30z" fill="#fff" /><path d="M24 56V30h52v26z" fill="#FFD43B" /></>,
];
const Box = () => <><path d="M8 120V58h84v62z" fill="#D9B27C" /><path d="M42 58h16v62H42z" fill="#2536D9" /><path d="M62 96h22v16H62z" fill="#fff" /></>;
/** Goods hop off the shelf, land as parcels on the counter, and leave. Scroll back and the shop restocks. */
export function Shelf({ children, note }: { children: ReactNode; note: string }) {
  const ref = useScene<HTMLElement>(({ gsap }, el) => {
    const goods = gsap.utils.toArray<HTMLElement>("[data-good]", el), tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true } }), van = el.querySelector("[data-exit]")!, rtl = document.documentElement.dir === "rtl" ? 1 : -1;
    const slots = gsap.utils.toArray<HTMLElement>("[data-slot]", el), boxes = gsap.utils.toArray<HTMLElement>("[data-box]", el); gsap.set(boxes, { autoAlpha: 0 });
    goods.forEach((g, i) => { const s = slots[i]!, at = i * 0.55, d = (k: "x" | "y") => () => { const a = g.getBoundingClientRect(), b = s.getBoundingClientRect(), t = gsap.getProperty(g, k) as number; return (k === "x" ? b.x - a.x : b.y - a.y) + t; }; tl.to(g, { x: d("x"), duration: 1, ease: "none" }, at).to(g, { y: "-=60", duration: 0.35, ease: "power2.out" }, at).to(g, { y: d("y"), duration: 0.65, ease: "power2.in" }, at + 0.35).to(g, { autoAlpha: 0, duration: 0.05 }, at + 0.98).fromTo(boxes[i]!, { autoAlpha: 0, scaleY: 0.5, scaleX: 1.2 }, { autoAlpha: 1, scaleY: 1, scaleX: 1, duration: 0.3, ease: "back.out(2.4)", immediateRender: false }, at + 0.98); });
    tl.to(boxes, { x: () => -rtl * innerWidth, duration: 2.2, stagger: { each: 0.09, from: rtl > 0 ? "end" : "start" }, ease: "power2.in" }, "+=0.35").fromTo(van, { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 0.6 }, "-=1");
  });
  return (
    <section ref={ref} className="stage copy-pink" style={{ "--stage": "360svh" } as CSSProperties}><div className="stage-pin flex flex-col">
      <div className="wrap relative z-10 pt-28">{children}</div>
      <div className="wrap mt-auto pb-[clamp(5.5rem,13svh,9rem)] still:pt-12"><div className="relative">
        <p data-exit className="absolute bottom-full end-0 mb-8 font-display text-[clamp(1.3rem,2.6vw,2.4rem)] font-bold motion:invisible still:static still:mb-6">{note}</p>
        <ul aria-hidden className="grid grid-cols-6 border-b-[10px] border-[#11153A] md:grid-cols-12">{GOODS.map((g, i) => <li key={i} className="max-md:nth-[n+7]:hidden"><svg data-good viewBox="0 0 100 120" className="block w-full px-[8%]">{g}</svg></li>)}</ul>
        <ul aria-hidden className="mt-3 grid grid-cols-6 items-end border-b-[10px] border-[#11153A]/25 md:mt-6 md:grid-cols-12">{GOODS.map((_, i) => <li key={i} data-slot className="max-md:nth-[n+7]:hidden"><svg data-box viewBox="0 0 100 120" className="block w-full px-[8%]" style={{ transformOrigin: "50% 100%" }}><Box /></svg></li>)}</ul>
      </div></div>
    </div></section>
  );
}
