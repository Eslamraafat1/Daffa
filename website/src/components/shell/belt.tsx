"use client";
import { useEffect, useRef } from "react";
import { motionOn } from "@/lib/motion";
import { play } from "@/lib/sound";
/** The wordmark rides a conveyor. Arabic travels as whole words, because its letters must stay joined. */
export function Belt({ word, arabic, hint }: { word: string; arabic: boolean; hint: string }) {
  const ref = useRef<HTMLDivElement>(null), items = arabic ? [word, word, word] : [...word, ...word];
  useEffect(() => {
    const el = ref.current; if (!el) return; const boxes = [...el.querySelectorAll<HTMLElement>("[data-box]")], rollers = el.querySelector<HTMLElement>("[data-rollers]"); let raf = 0, seen = false, last = 0, x = 0, push = 0; const dir = arabic ? -1 : 1, off = boxes.map(() => ({ y: 0, v: 0, r: 0, w: 0 }));
    const loop = (t: number) => { const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; if (motionOn()) { push *= 0.96; x += (46 + push) * dt * dir; const W = el.clientWidth, gap = Math.max(W / boxes.length, boxes[0]?.offsetWidth ?? 200), T = gap * boxes.length; boxes.forEach((b, i) => { const o = off[i]!; o.v += -o.y * 60 * dt; o.v *= 0.92; o.y += o.v * dt * 10; o.w += -o.r * 60 * dt; o.w *= 0.93; o.r += o.w * dt * 10; const p = ((((i * gap + x) % T) + T) % T) - (T - W) / 2; b.style.transform = `translate(${p}px,${Math.min(0, o.y)}px) rotate(${o.r}deg)`; }); if (rollers) rollers.style.backgroundPositionX = `${x}px`; } if (seen) raf = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { const on = !!e?.isIntersecting; if (on && !seen) { seen = true; last = performance.now(); raf = requestAnimationFrame(loop); } else if (!on) { seen = false; cancelAnimationFrame(raf); } }); io.observe(el);
    const nudge = (e: PointerEvent) => { const b = (e.target as Element).closest<HTMLElement>("[data-box]"), i = b ? boxes.indexOf(b) : -1; if (i < 0) return; off[i]!.v -= 26; off[i]!.w += (Math.random() - 0.5) * 14; push += 90; play("tick"); }; el.addEventListener("pointerdown", nudge); const over = (e: PointerEvent) => { const b = (e.target as Element).closest<HTMLElement>("[data-box]"), i = b ? boxes.indexOf(b) : -1; if (i >= 0 && Math.abs(off[i]!.y) < 2) off[i]!.v -= 8; }; el.addEventListener("pointerover", over);
    return () => { cancelAnimationFrame(raf); io.disconnect(); el.removeEventListener("pointerdown", nudge); el.removeEventListener("pointerover", over); };
  }, [arabic]);
  return <div ref={ref} aria-hidden="true" data-cursor={hint} className="relative h-[clamp(9rem,24vw,22rem)] select-none" dir="ltr">
    {items.map((c, i) => <div key={i} data-box className="absolute bottom-8 left-0 grid h-[78%] touch-manipulation place-items-center will-change-transform" style={{ width: `${100 / items.length}%`, transform: `translateX(${i * 100}%)` }}><span dir="auto" className="font-display font-extrabold leading-[1.35] text-carbon" style={{ fontSize: `clamp(5rem,${arabic ? 15 : 17}vw,16rem)` }}>{c}</span></div>)}
    <div data-rollers className="absolute inset-x-0 bottom-0 h-8 border-t-4 border-ink bg-[radial-gradient(circle_at_50%_50%,var(--ink)_0_9px,transparent_10px)] bg-[length:44px_100%]" /></div>;
}
