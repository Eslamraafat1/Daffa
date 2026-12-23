"use client";
import { useRef } from "react";
import { useLocale } from "next-intl";
import { MESS } from "@/content/home";
import { useScene } from "@/lib/motion";
import { cn, pick } from "@/lib/cn";
import { Icon } from "../ui/icons";
import { play } from "@/lib/sound";
const face = { chat: "rounded-[14px] rounded-es-[3px] bg-[#DDF5E4] text-[#11153A]", call: "rounded-[3px] bg-ink text-bg", note: "bg-yellow text-on-copy shadow-[0_12px_18px_-12px_rgb(17_21_58/.5)]" } as const;
/** Real little rigid bodies: gravity, floor, walls, stacking and throwing. Then scroll files them into one clean column with Flip. */
export function Mess() {
  const l = useLocale(), ar = l === "ar", pit = useRef<HTMLDivElement>(null);
  const ref = useScene<HTMLElement>(({ gsap, ScrollTrigger, Flip }, el) => {
    const box = pit.current!, items = [...box.querySelectorAll<HTMLElement>("[data-it]")], stage = el.querySelector<HTMLElement>(".stage-pin")!, heads = gsap.utils.toArray<HTMLElement>("[data-head]", el);
    type B = { el: HTMLElement; x: number; y: number; vx: number; vy: number; r: number; vr: number; w: number; h: number; grab: boolean };
    let W = 0, H = 0, raf = 0, last = 0, live = false, sorted = false; const bodies: B[] = [];
    const reset = () => { W = box.clientWidth; H = box.clientHeight; items.forEach((it, i) => { const w = it.offsetWidth, h = it.offsetHeight, b: B = { el: it, w, h, x: (W - w) * (0.06 + ((i * 0.37) % 0.88)), y: -h - i * 110, vx: (i % 2 ? 1 : -1) * 60, vy: 0, r: (i % 2 ? 1 : -1) * (8 + i * 3), vr: 0, grab: false }; bodies[i] = b; }); };
    const draw = (b: B) => { b.el.style.transform = `translate(${b.x}px,${b.y}px) rotate(${b.r}deg)`; };
    const step = (dt: number) => {
      for (const b of bodies) { if (b.grab) continue; b.vy += 2300 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.r += b.vr * dt; b.vx *= 0.992; b.vr *= 0.98; if (b.y + b.h > H) { b.y = H - b.h; if (b.vy > 260) { b.vr += b.vx * 0.25; play("tick"); } b.vy *= -0.32; b.vx *= 0.86; b.vr *= 0.7; const flat = Math.round(b.r / 180) * 180 + (b.w % 7) - 3; b.r += (flat - b.r) * 0.12; } if (b.x < 0) { b.x = 0; b.vx = Math.abs(b.vx) * 0.5; } if (b.x + b.w > W) { b.x = W - b.w; b.vx = -Math.abs(b.vx) * 0.5; } }
      for (let k = 0; k < 3; k++) for (let i = 0; i < bodies.length; i++) for (let j = i + 1; j < bodies.length; j++) { const a = bodies[i]!, b = bodies[j]!, dx = b.x + b.w / 2 - a.x - a.w / 2, dy = b.y + b.h / 2 - a.y - a.h / 2, ox = (a.w + b.w) / 2 - Math.abs(dx), oy = (a.h + b.h) / 2 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue; const ma = a.grab ? 0 : 0.5, mb = b.grab ? 0 : 0.5, s = ma + mb || 1; if (ox < oy) { const d = Math.sign(dx) || 1; a.x -= (d * ox * ma) / s; b.x += (d * ox * mb) / s; const v = (a.vx + b.vx) / 2; a.vx = v - d * 20; b.vx = v + d * 20; } else { const d = Math.sign(dy) || 1; a.y -= (d * oy * ma) / s; b.y += (d * oy * mb) / s; const v = (a.vy + b.vy) / 2; if (d > 0) { a.vy = Math.min(a.vy, v); b.vy = Math.max(b.vy, v) * 0.6; } else { b.vy = Math.min(b.vy, v); a.vy = Math.max(a.vy, v) * 0.6; } if (a.y + a.h > H) a.y = H - a.h; if (b.y + b.h > H) b.y = H - b.h; a.vr += dx * -0.05; b.vr += dx * 0.05; } }
    };
    const loop = (t: number) => { if (!live || sorted) return; const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; step(dt / 2); step(dt / 2); bodies.forEach(draw); raf = requestAnimationFrame(loop); };
    const run = (on: boolean) => { if (on && !live && !sorted) { live = true; last = performance.now(); raf = requestAnimationFrame(loop); } else if (!on) { live = false; cancelAnimationFrame(raf); } };
    box.dataset.live = ""; reset(); bodies.forEach(draw);
    const io = new IntersectionObserver(([e]) => run(!!e?.isIntersecting), { threshold: 0.12 }); io.observe(stage);
    let g: { b: B; dx: number; dy: number; px: number; py: number; t: number } | null = null;
    const down = (e: PointerEvent) => { if (sorted) return; const it = (e.target as Element).closest<HTMLElement>("[data-it]"), b = bodies.find((x) => x.el === it); if (!b) return; const r = box.getBoundingClientRect(); b.grab = true; g = { b, dx: e.clientX - r.x - b.x, dy: e.clientY - r.y - b.y, px: e.clientX, py: e.clientY, t: e.timeStamp }; b.el.setPointerCapture(e.pointerId); b.el.style.zIndex = "5"; };
    const move = (e: PointerEvent) => { if (!g) return; const r = box.getBoundingClientRect(), dt = Math.max(8, e.timeStamp - g.t) / 1000; g.b.x = e.clientX - r.x - g.dx; g.b.y = e.clientY - r.y - g.dy; g.b.vx = gsap.utils.clamp(-1800, 1800, (e.clientX - g.px) / dt); g.b.vy = gsap.utils.clamp(-1800, 1800, (e.clientY - g.py) / dt); g.b.vr = g.b.vx * 0.15; Object.assign(g, { px: e.clientX, py: e.clientY, t: e.timeStamp }); };
    const up = () => { if (g) { g.b.grab = false; g.b.el.style.zIndex = ""; g = null; } };
    box.addEventListener("pointerdown", down); box.addEventListener("pointermove", move); box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    const sort = (on: boolean) => { if (on === sorted) return; up(); const st = Flip.getState(items, { props: "borderRadius,backgroundColor,color" }); sorted = on; run(false); if (on) { items.forEach((it) => { it.style.transform = ""; }); box.dataset.sorted = ""; } else { delete box.dataset.sorted; bodies.forEach(draw); } Flip.from(st, { duration: 0.85, ease: "power3.inOut", stagger: 0.035, absolute: true, scale: false, onComplete: () => { if (!sorted) run(true); } }); gsap.to(heads[0]!, { autoAlpha: on ? 0 : 1, y: on ? -30 : 0, duration: 0.35 }); gsap.to(heads[1]!, { autoAlpha: on ? 1 : 0, y: on ? 0 : 30, duration: 0.45, delay: on ? 0.25 : 0 }); };
    gsap.set(heads[1]!, { autoAlpha: 0, y: 30 });
    ScrollTrigger.create({ trigger: el, start: "top top", end: "bottom bottom", onUpdate: (s) => sort(s.progress > 0.42), onRefresh: (s) => sort(s.progress > 0.42) });
    const rs = () => { if (!sorted) reset(); }; addEventListener("resize", rs);
    return () => { run(false); io.disconnect(); removeEventListener("resize", rs); box.removeEventListener("pointerdown", down); box.removeEventListener("pointermove", move); box.removeEventListener("pointerup", up); box.removeEventListener("pointercancel", up); delete box.dataset.live; delete box.dataset.sorted; items.forEach((i) => i.removeAttribute("style")); heads.forEach((i) => i.removeAttribute("style")); };
  });
  return (
    <section ref={ref} id="mess" className="stage relative bg-sunk" style={{ "--stage": "220svh" } as React.CSSProperties} aria-labelledby="mess-h">
      <div className="stage-pin flex flex-col pt-24">
        <div className="wrap relative motion:grid">
          <div data-head className="motion:[grid-area:1/1]"><h2 id="mess-h" className="display display-2 max-w-[16ch]">{ar ? "هكذا يبدو يوم الشحن بلا منظّم." : "A shipping day with nobody at the helm."}</h2><p className="lead mt-3 motion:block still:hidden">{ar ? "ارمها إن شئت. لن تختفي." : "Throw them around. They won’t go away."}</p></div>
          <div data-head className="motion:[grid-area:1/1] motion:invisible still:mt-6"><p className="display display-2 max-w-[16ch] text-carbon">{ar ? "ثم يصبح قائمة واحدة." : "Then it becomes one list."}</p><p className="lead mt-3">{ar ? "كل رسالة تتحوّل إلى طلب له حالة وصاحب." : "Every message turns into an order with a status and an owner."}</p></div>
        </div>
        <div ref={pit} data-cursor={ar ? "ارمِها" : "Throw it"} className="mess wrap relative mt-6 w-full flex-1 pb-24 md:[&[data-sorted]]:pe-[22rem]">
          {MESS.map((m, i) => (
            <div key={i} data-it className={cn("mess-it flex w-max max-w-[24rem] touch-pan-y select-none items-center gap-3 px-4 py-3 text-[1.05rem] md:text-[clamp(1.2rem,1.9vw,1.75rem)] md:px-7 md:py-5 font-semibold", face[m.kind])}>
              <Icon name={m.kind === "call" ? "phone" : m.kind === "note" ? "alert" : "chat"} className="size-[1.2em] shrink-0" /><span>{pick(l, m.text)}</span>
              <span className="mess-done hidden items-center gap-2 font-medium"><Icon name="check" className="size-4 text-ok" />{pick(l, m.order)}</span>
            </div>))}
        </div>
      </div>
    </section>
  );
}
