"use client";
import { useEffect, useRef, useState } from "react";
import { motionOn } from "@/lib/motion";
import { Gate } from "../three/gate";
import type { FilmProps } from "../three/film-scene";
const load = () => import("../three/film-scene");
/** The live canvas over a picture. */
export function Alive({ name, eager, flip }: { name: string; eager?: boolean; flip?: boolean }) { const [props] = useState<FilmProps>(() => ({ name, flip })); return <Gate load={load} props={props} eager={eager} className="absolute inset-0" />; }
/** The live canvas of a film, plus the one job the page needs without 3D: showing the step the scroll has reached. */
export function FilmStage({ name, beats, data, flip }: { name: string; beats: number; data?: number[]; flip: boolean }) {
  const mark = useRef<HTMLSpanElement>(null), [props] = useState<FilmProps>(() => ({ name, film: true, beats, data, flip }));
  useEffect(() => {
    const host = mark.current!.closest<HTMLElement>("[data-film]")!, all = [...host.querySelectorAll<HTMLElement>("[data-beat]")]; let now = -1, raf = 0;
    const read = () => { raf = 0; const b = host.getBoundingClientRect(); if (b.top > innerHeight || b.bottom < 0) return; const p = Math.min(1, Math.max(0, -b.top / Math.max(1, b.height - innerHeight))), i = motionOn() ? Math.min(beats - 1, Math.floor(p * beats)) : 0; host.style.setProperty("--p", p.toFixed(4)); if (i === now) return; now = i; for (const x of all) { const k = Number(x.dataset.beat); x.dataset.at = k === i ? "now" : k < i ? "past" : "next"; } };
    const ask = () => { raf ||= requestAnimationFrame(read); }; read(); addEventListener("scroll", ask, { passive: true }); addEventListener("resize", ask); return () => { cancelAnimationFrame(raf); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, [beats]);
  return <><span ref={mark} hidden /><Gate load={load} props={props} className="absolute inset-0" /></>;
}
