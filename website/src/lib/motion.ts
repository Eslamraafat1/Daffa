"use client";
import { useEffect, useRef, type RefObject } from "react";
export type GsapKit = typeof import("./gsap-kit");
let kit: Promise<GsapKit> | undefined;
/** GSAP never ships with the first load: it arrives when the first scene comes near the viewport. */
export const loadGsap = () => (kit ??= import("./gsap-kit"));
export const motionOn = () => typeof document !== "undefined" && document.documentElement.dataset.motion === "on";
export const isRtl = () => document.documentElement.dir === "rtl";
export function setMotion(on: boolean) { localStorage.setItem("daffa-motion", on ? "on" : "off"); document.documentElement.dataset.motion = on ? "on" : "off"; window.dispatchEvent(new Event("daffa:motion")); }

/** Runs `setup` inside a gsap.context once the element is near, and reverts it on unmount or when motion is switched off. */
export function useScene<T extends HTMLElement>(setup: (k: GsapKit, el: T) => void | (() => void), opts: { margin?: string } = {}): RefObject<T | null> {
  const ref = useRef<T>(null), fn = useRef(setup);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    let ctx: { revert: () => void } | undefined, extra: void | (() => void), dead = false, near = false, sleep: (() => void) | undefined;
    const stop = () => { extra?.(); extra = undefined; ctx?.revert(); ctx = undefined; };
    const start = async () => {
      if (!near || ctx || !motionOn()) return;
      const [k] = await Promise.all([loadGsap(), document.fonts.ready]);
      if (dead || ctx || !motionOn()) return;
      ctx = k.gsap.context(() => { extra = fn.current(k, el); }, el);
    };
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { near = true; io.disconnect(); sleep = whenAwake(() => void start()); } }, { rootMargin: opts.margin ?? "900px 0px" });
    io.observe(el);
    const sync = () => (motionOn() ? void start() : stop());
    window.addEventListener("daffa:motion", sync);
    return () => { dead = true; sleep?.(); io.disconnect(); window.removeEventListener("daffa:motion", sync); stop(); };
  }, [opts.margin]);
  return ref;
}
let gl2: boolean | undefined;
/** Starting a WebGL context blocks the page for a tenth of a second or more, so it is tried once, and never while the page is opening. */
function hasGl(): boolean { try { const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true }); const info = gl?.getExtension("WEBGL_debug_renderer_info"), name = gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : ""; gl?.getExtension("WEBGL_lose_context")?.loseContext(); return !!gl && !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(name); } catch { return false; } }
/** A scene that crawls hands its place back to the picture, for the rest of the visit. */
export function give3dUp() { gl2 = false; dispatchEvent(new Event("daffa:3d")); }
/** Weak device, data saver or no WebGL: use the poster. */
export function canWebgl(): boolean {
  if (!motionOn()) return false;
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (n.connection?.saveData || /2g/.test(n.connection?.effectiveType ?? "") || (n.deviceMemory ?? 8) < 4 || (n.hardwareConcurrency ?? 8) < 4) return false;
  return (gl2 ??= hasGl());
}
/** On a phone the 3D and the choreography wait for the first touch, scroll or key: the still picture is the same view, and nobody pays battery or data for a scene they never look at. */
export const whenAwake = (fn: () => void) => {
  if (!matchMedia("(hover:none)").matches || scrollY > 8) { fn(); return () => {}; }
  const ev = ["pointerdown", "touchstart", "scroll", "keydown"], off = () => ev.forEach((e) => removeEventListener(e, go)), go = () => { off(); fn(); };
  ev.forEach((e) => addEventListener(e, go, { passive: true })); return off;
};
export const whenIdle = (fn: () => void, timeout = 2500) => { if ("requestIdleCallback" in window) { const id = requestIdleCallback(fn, { timeout }); return () => cancelIdleCallback(id); } const id = setTimeout(fn, 600); return () => clearTimeout(id); };
