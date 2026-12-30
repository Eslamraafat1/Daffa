"use client";
import { useEffect, useRef } from "react";
import * as THREE from "three";
import { start } from "@/three/films";
import { disposeAll } from "@/three/kit";
import { give3dUp } from "@/lib/motion";
export type FilmProps = { name: string; film?: boolean; beats?: number; data?: number[]; flip?: boolean };
/** One paper world on one canvas. As a film it follows the scroll of its tall section; as a picture it covers its frame exactly like the photo under it. */
export default function FilmScene({ name, film = false, beats = 1, data, flip = false }: FilmProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const wrap = box.current!, host = film ? wrap.closest<HTMLElement>("[data-film]")! : wrap, r = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }), cv = r.domElement; let dpr = Math.min(devicePixelRatio, 1.6), W = 1, H = 1, raf = 0, dead = false;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.VSMShadowMap; r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.03; r.setPixelRatio(dpr); cv.style.cssText = `width:100%;height:100%;display:block;opacity:0;transition:opacity .5s;${flip ? "transform:scaleX(-1);" : ""}`; wrap.append(cv);
    const world = start(name, film, wrap.clientWidth / Math.max(1, wrap.clientHeight), innerWidth < 760 ? 1024 : 2048, data), { cam } = world;
    const size = () => { W = Math.max(1, wrap.clientWidth); H = Math.max(1, wrap.clientHeight); r.setSize(W, H, false); }, ro = new ResizeObserver(size); size(); ro.observe(wrap);
    const s = { p: -1, t: 0, px: 0, py: 0, spin: 0, v: 0 }, move = (e: PointerEvent) => { const b = wrap.getBoundingClientRect(); s.px = THREE.MathUtils.clamp(((e.clientX - b.x) / b.width) * 2 - 1, -1, 1) * (flip ? -1 : 1); s.py = THREE.MathUtils.clamp(((e.clientY - b.y) / b.height) * 2 - 1, -1, 1); if (drag !== null) { const d = (e.clientX - drag) / 260; drag = e.clientX; s.v = d * 40 * (flip ? -1 : 1); s.spin += d * (flip ? -1 : 1); } };
    let drag: number | null = null; const down = (e: PointerEvent) => { drag = e.clientX; }, up = () => { drag = null; }; host.addEventListener("pointerdown", down); addEventListener("pointerup", up); addEventListener("pointercancel", up); addEventListener("pointermove", move, { passive: true });
    let last = 0, slow = 0, seen = 0, crawl = 0, paper = "";
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick); const raw = (now - last) / 1000; last = now; if (raw <= 0 || document.hidden) return; const dt = Math.min(raw, 0.05), b = host.getBoundingClientRect(), want = film ? -b.top / Math.max(1, b.height - innerHeight) : (innerHeight - b.top) / (innerHeight + b.height), q = THREE.MathUtils.clamp(want, 0, 1);
      s.p = s.p < 0 ? q : s.p + (q - s.p) * Math.min(1, dt * 6); s.t += dt; if (drag === null) { s.spin += s.v * dt; s.v *= Math.exp(-dt * 1.6); }
      const fov = world.frame({ p: s.p, b: s.p * beats, t: s.t, dt, px: s.px, py: s.py, spin: s.spin }), a = W / H, low = W < 900; cam.aspect = a;
      if (film) { cam.fov = low ? Math.min(66, fov * (a < 0.8 ? (host.dataset.film === "wide" ? 1.85 : 1.7) : 1.25)) : fov; const wide = host.dataset.film === "wide"; cam.setViewOffset(W, H, low || wide ? 0 : -W * 0.17, low ? H * (wide ? 0.06 : 0.12) : wide ? H * 0.045 : -H * 0.045, W, H); }
      else cam.fov = a > 4 / 3 ? (2 * Math.atan((Math.tan((fov * Math.PI) / 360) * 4) / 3 / a) * 180) / Math.PI : fov;
      cam.updateProjectionMatrix(); r.render(world.scene, cam);
      if (world.paper) { const c = world.scene.background as THREE.Color, h = c.getStyle(); if (h !== paper) { paper = h; const dark = c.r * 0.3 + c.g * 0.6 + c.b * 0.1 < 0.22; for (const [k, v] of [["--g", h], ["--ink", dark ? "#EEF0FF" : "#11153A"], ["--ink-muted", dark ? "#C9CEEF" : "#3F4468"]] as const) host.style.setProperty(k, v); } }
      // A slow graphics card gets fewer pixels. One that crawls (under 8 frames a second, eight frames in a row) gets the picture instead.
      crawl = raw > 0.125 && !document.hidden ? crawl + 1 : 0; if (crawl >= 8) { give3dUp(); return; }
      if (++seen > 20 && raw < 0.2) { slow = slow * 0.94 + (raw > 0.027 ? 0.06 : 0); if (slow > 0.6 && dpr > 0.8) { dpr = dpr > 1 ? 1 : 0.75; r.setPixelRatio(dpr); size(); slow = 0; seen = 0; } }
    };
    r.compileAsync(world.scene, cam).catch(() => undefined).then(() => { if (dead) return; last = performance.now() - 16; raf = requestAnimationFrame((n) => { tick(n); cv.style.opacity = "1"; }); });
    return () => { dead = true; cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener("pointerdown", down); removeEventListener("pointerup", up); removeEventListener("pointercancel", up); removeEventListener("pointermove", move); disposeAll(world.scene); world.sun.dispose?.(); r.dispose(); r.forceContextLoss(); cv.remove(); };
  }, [name, film, beats, data, flip]);
  return <div ref={box} className="size-full" />;
}
