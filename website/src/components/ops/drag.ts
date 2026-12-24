"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export const QUEUE = "queue";
export type Lift = { id: string; from: string; how: "pointer" | "keys" };
const EDGE = 90;
/**
 * Moving one slip between places marked `data-lane`. A mouse drags the whole slip; a finger or pen drags its `data-grip`,
 * so the rest of the slip still scrolls the page. The same state serves the keyboard.
 */
export function useSlipDrag(onDrop: (id: string, from: string, to: string) => void) {
  const [lift, setLift] = useState<Lift | null>(null), [over, setOver] = useState<string | null>(null), ghost = useRef<HTMLDivElement>(null), dragged = useRef(false), stop = useRef<(() => void) | null>(null), drop = useRef(onDrop);
  useEffect(() => { drop.current = onDrop; });
  useEffect(() => () => stop.current?.(), []);
  const cancel = useCallback(() => { stop.current?.(); setLift(null); setOver(null); }, []);
  const down = useCallback((e: React.PointerEvent, id: string, from: string) => {
    if (e.button !== 0 || !e.isPrimary || (e.pointerType !== "mouse" && !(e.target as Element).closest("[data-grip]"))) return;
    const x0 = e.clientX, y0 = e.clientY; let on = false, x = x0, y = y0, raf = 0, last: string | null = null; dragged.current = false;
    const place = () => { if (ghost.current) ghost.current.style.transform = `translate(${x}px,${y}px)`; };
    const hit = () => { const to = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-lane]")?.dataset.lane ?? null; if (to !== last) { last = to; setOver(to); } };
    const roll = () => { const d = y < EDGE ? y - EDGE : y > innerHeight - EDGE ? y - innerHeight + EDGE : 0; if (d) scrollBy(0, d / 6); hit(); raf = requestAnimationFrame(roll); };
    const move = (m: PointerEvent) => { if (m.pointerId !== e.pointerId) return; x = m.clientX; y = m.clientY; if (!on && Math.hypot(x - x0, y - y0) > 6) { on = true; dragged.current = true; document.documentElement.style.cursor = "grabbing"; getSelection()?.removeAllRanges(); setLift({ id, from, how: "pointer" }); raf = requestAnimationFrame(roll); } if (on) { m.preventDefault(); place(); hit(); } };
    const end = (commit: boolean) => { stop.current?.(); if (on && commit && last && last !== from) drop.current(id, from, last); setLift(null); setOver(null); };
    const up = (m: PointerEvent) => { if (m.pointerId === e.pointerId) end(true); }, lost = () => end(false), esc = (k: KeyboardEvent) => { if (k.key === "Escape" && on) { k.preventDefault(); k.stopPropagation(); end(false); } }, sel = (s: Event) => { if (on) s.preventDefault(); };
    stop.current?.(); stop.current = () => { cancelAnimationFrame(raf); document.documentElement.style.cursor = ""; removeEventListener("pointermove", move); removeEventListener("pointerup", up); removeEventListener("pointercancel", lost); removeEventListener("keydown", esc, true); removeEventListener("selectstart", sel); stop.current = null; };
    addEventListener("pointermove", move, { passive: false }); addEventListener("pointerup", up); addEventListener("pointercancel", lost); addEventListener("keydown", esc, true); addEventListener("selectstart", sel);
  }, []);
  /** The ghost mounts one frame after the drag starts, so it is put under the pointer when it appears. */
  const ghostRef = useCallback((el: HTMLDivElement | null) => { ghost.current = el; if (el && !el.style.transform) el.style.transform = "translate(-999px,-999px)"; }, []);
  /** A click that ends a drag is not a click. */
  const wasDrag = () => { const d = dragged.current; dragged.current = false; return d; };
  return { lift, over, down, cancel, ghostRef, wasDrag, liftKeys: (id: string, from: string, first: string | null) => { setLift({ id, from, how: "keys" }); setOver(first); }, setOver };
}
