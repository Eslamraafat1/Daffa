"use client";
import { useEffect, useRef, type RefObject } from "react";
import * as THREE from "three";
import { Harbour } from "@/three/harbour";
import type { HarbourState, Phase, STOPS } from "@/three/harbour-data";
import { give3dUp } from "@/lib/motion";
export type HarbourProps = { kind: keyof typeof STOPS; flip: boolean; phase: Phase; /** Read on every frame, so new numbers never rebuild the scene. */ state: RefObject<HarbourState> };
/** Draws the harbour behind a [data-harbour] section and keeps the section's [data-stop] labels over their stops. */
export default function HarbourScene({ kind, flip, phase, state }: HarbourProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wrap = box.current!, host = wrap.closest<HTMLElement>("[data-harbour]")!, r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }), cv = r.domElement, world = new Harbour(kind, flip, phase, innerWidth < 760 ? 1024 : 2048), stops = [...host.querySelectorAll<HTMLElement>("[data-stop]")];
    let W = 1, H = 1, dpr = Math.min(devicePixelRatio, 1.5), raf = 0, last = 0, t = 0, dead = false, crawl = 0, slow = 0, seen = 0, px = 0, py = 0, tx = 0, ty = 0;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.02; r.setPixelRatio(dpr); cv.style.cssText = "width:100%;height:100%;display:block;opacity:0;transition:opacity .6s"; wrap.append(cv);
    const size = () => { W = Math.max(1, wrap.clientWidth); H = Math.max(1, wrap.clientHeight); r.setSize(W, H, false); }, ro = new ResizeObserver(size); size(); ro.observe(wrap);
    const move = (e: PointerEvent) => { const b = wrap.getBoundingClientRect(); tx = THREE.MathUtils.clamp(((e.clientX - b.x) / b.width) * 2 - 1, -1, 1); ty = THREE.MathUtils.clamp(((e.clientY - b.y) / b.height) * 2 - 1, -1, 1); }; host.addEventListener("pointermove", move, { passive: true });
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick); const raw = (now - last) / 1000; last = now; if (raw <= 0 || document.hidden) return; const dt = Math.min(raw, 0.05); t += dt; px += (tx - px) * Math.min(1, dt * 3); py += (ty - py) * Math.min(1, dt * 3);
      world.frame(state.current, t, dt, px, py, W / H); r.render(world.scene, world.cam);
      stops.forEach((el, i) => { const g = world.tags[i]; if (!g) return; const half = el.offsetWidth / 2 + 4; el.style.transform = `translate(${Math.round(THREE.MathUtils.clamp(g.x * W, g.on ? half : -999, g.on ? W - half : W + 999))}px,${Math.round(g.y * H)}px) translate(-50%,0)`; el.style.visibility = g.on ? "" : "hidden"; });
      crawl = raw > 0.125 ? crawl + 1 : 0; if (crawl >= 8) { give3dUp(); return; }
      if (++seen > 20 && raw < 0.2) { slow = slow * 0.94 + (raw > 0.027 ? 0.06 : 0); if (slow > 0.6 && dpr > 0.8) { dpr = dpr > 1 ? 1 : 0.75; r.setPixelRatio(dpr); size(); slow = 0; seen = 0; } }
    };
    r.compileAsync(world.scene, world.cam).catch(() => undefined).then(() => { if (dead) return; last = performance.now() - 16; raf = requestAnimationFrame((n) => { host.dataset.live = ""; tick(n); cv.style.opacity = "1"; }); });
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener("pointermove", move); delete host.dataset.live; for (const el of stops) { el.style.transform = ""; el.style.visibility = ""; } world.dispose(); r.dispose(); r.forceContextLoss(); cv.remove(); };
  }, [kind, flip, phase, state]);
  return <div ref={box} className="size-full" />;
}
