"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import { canWebgl, whenAwake, whenIdle } from "@/lib/motion";
/** Allows one live canvas at a time: the most visible scene wins, others show their poster. */
const live = new Map<symbol, { ratio: number; set: (v: boolean) => void }>();
function elect() { let best: symbol | null = null, r = 0.02; for (const [k, v] of live) if (v.ratio > r) { r = v.ratio; best = k; } for (const [k, v] of live) v.set(k === best); }
export function Gate<P extends object>({ load, props, className, eager }: { load: () => Promise<{ default: ComponentType<P> }>; props: P; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null), [on, setOn] = useState(false), [C, setC] = useState<ComponentType<P> | null>(null), key = useRef(Symbol());
  useEffect(() => {
    const el = ref.current; if (!el) return; const k = key.current; let cancel: (() => void) | undefined, ok = false, awake = false;
    const io = new IntersectionObserver(([e]) => { if (!ok) return; const h = innerHeight || 1, vis = e?.isIntersecting ? Math.min(e.intersectionRect.height, h) / h : 0; live.set(k, { ratio: vis, set: setOn }); elect(); }, { threshold: [0, 0.05, 0.2, 0.4, 0.6, 0.8, 1], rootMargin: "10% 0px" });
    const pre = new IntersectionObserver(([e]) => { if (e?.isIntersecting && ok) { pre.disconnect(); cancel = whenIdle(() => load().then((m) => setC(() => m.default)), eager ? 1500 : 3000); } }, { rootMargin: "120% 0px" });
    const sync = () => { if (!awake) return; ok = canWebgl(); if (!ok) { live.delete(k); setOn(false); elect(); } else { io.unobserve(el); io.observe(el); pre.observe(el); } }; addEventListener("daffa:motion", sync); addEventListener("daffa:3d", sync);
    const sleep = whenAwake(() => { cancel = whenIdle(() => { awake = true; sync(); }, 1000); });
    return () => { io.disconnect(); pre.disconnect(); sleep(); cancel?.(); live.delete(k); elect(); removeEventListener("daffa:motion", sync); removeEventListener("daffa:3d", sync); };
  }, [load, eager]);
  return <div ref={ref} className={className} aria-hidden="true">{on && C && <C {...props} />}</div>;
}
