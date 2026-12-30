"use client";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { cn } from "@/lib/cn";
import { useLiveEvent, type LiveMsg } from "@/lib/live";
import { Link } from "@/i18n/routing";
import { Rolling } from "../ui/rolling";
import { Gate } from "../three/gate";
import type { HarbourProps } from "../three/harbour-scene";
import { perBox, phaseAt, SKY, type HarbourState, type Phase, type Wheels } from "@/three/harbour-data";
import { useL } from "./provider";

const load = () => import("../three/harbour-scene");
export type Stop = { id: string; label: string; n: number; bad?: number; note?: string; href?: string; on?: boolean; onPick?: () => void };
/** The colours follow the viewer's own clock. The dark theme is always night. */
function usePhase(): Phase { const { resolvedTheme } = useTheme(), [h, set] = useState<number | null>(null); useEffect(() => { const f = () => set(new Date().getHours()); f(); const id = setInterval(f, 60_000); return () => clearInterval(id); }, []); return h === null ? "day" : resolvedTheme === "dark" ? "night" : phaseAt(h); }
/** The live harbour at the top of a dashboard: one stop for each country or stage, one box for each parcel, one vehicle for each driver at work.
    Without 3D the same numbers stand as flat stacks, so nothing is ever missing. */
export function HarbourHead({ kind, title, lead, actions, stops, fleet, label, hit, children }: { kind: HarbourProps["kind"]; title: ReactNode; lead?: ReactNode; actions?: ReactNode; stops: Stop[]; fleet: Wheels[]; label: string; /** Which stop an event belongs to, or -1. */ hit?: (m: LiveMsg) => number; /** The counters along the quay. */ children?: ReactNode }) {
  const { t, rtl } = useL(), phase = usePhase(), sky = SKY[phase], dark = phase === "night", state = useRef<HarbourState>({ stock: [], stuck: [], fleet: [], focus: -1, beats: stops.map(() => 0) }), each = perBox(stops.map((s) => s.n));
  useEffect(() => { Object.assign(state.current, { stock: stops.map((s) => s.n), stuck: stops.map((s) => s.bad ?? 0), fleet, focus: stops.findIndex((s) => s.on) }); });
  useLiveEvent((m) => { const i = hit?.(m) ?? -1; if (i >= 0) state.current.beats[i] = (state.current.beats[i] ?? 0) + 1; });
  const vars = { "--sky": sky.sky, "--sea": sky.sea, "--quay": sky.quay, "--bg": sky.sky, "--ink": sky.ink, "--ink-muted": dark ? "#C3C9F2" : "#43486F", "--surface": dark ? "#141936" : "#FFFFFF", "--sunk": dark ? "#0B0E24" : "#E7EAF4", "--line": dark ? "#3A4377" : "#C9CEE3", "--carbon": dark ? "#8E9BFF" : "#2536D9", "--on-carbon": dark ? "#0B0E24" : "#FFFFFF", "--bad": dark ? "#FF8B93" : "#B3202E", "--n": stops.length } as CSSProperties;
  const props = { kind, flip: rtl, phase, state } satisfies HarbourProps;
  return (
    <section data-harbour={kind} style={vars} className="harbour mb-6 overflow-hidden rounded-sheet text-ink">
      <div className="harbour-view relative isolate"><Scene {...props} />
      <header className="pointer-events-none relative z-10 flex flex-wrap items-start gap-x-6 gap-y-3 p-4 sm:p-6 [&_a]:pointer-events-auto [&_button]:pointer-events-auto"><div className="min-w-0 flex-1 basis-72"><h1 className="font-display text-[1.7rem] font-extrabold leading-[1.4] ltr:leading-tight ltr:tracking-[-.03em] md:text-[2.5rem]">{title}</h1>{lead && <div className="-mx-2 mt-1 w-fit rounded-sheet px-2 py-0.5 text-muted" style={{ background: "color-mix(in srgb,var(--sky) 86%,transparent)" }}>{lead}</div>}</div>{actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}</header>
      <ul aria-label={label} className="harbour-stops">{stops.map((s) => { const inner = <><span aria-hidden="true" className="pile" style={{ "--h": Math.min(9, Math.ceil(s.n / Math.max(1, Math.ceil(Math.max(...stops.map((x) => x.n)) / 9)))) } as CSSProperties} /><span className={cn("chip", s.on && "on", !s.n && "nil")}><b className="print"><Roll n={s.n} /></b><span className="min-w-0 truncate">{s.label}</span>{!!s.bad && <i title={s.note}><span className="sr-only">{s.note}</span></i>}</span></>; return <li key={s.id} data-stop={s.id}>{s.href ? <Link href={s.href}>{inner}</Link> : <button type="button" aria-pressed={!!s.on} onClick={s.onPick}>{inner}</button>}</li>; })}</ul>
      {each > 1 && <p className="absolute end-4 top-[7.5rem] z-10 text-[.9rem] text-muted max-md:hidden">{t({ ar: `كل صندوق في المشهد = ${each} شحنات`, en: `Each box in the scene = ${each} parcels` })}</p>}
      </div>
      {children && <div className="quay-strip">{children}</div>}
    </section>
  );
}
/** A change of light restarts the canvas; new numbers never do. */
function Scene(p: HarbourProps) { return <Gate load={load} props={p} eager className="absolute inset-0 -z-10" />; }
/** A number whose digits roll when it changes. */
export function Roll({ n, className }: { n: number | string; className?: string }) { return <span className={className}><span className="sr-only">{n}</span><span aria-hidden="true" dir="ltr" className="inline-block"><Rolling text={String(n)} /></span></span>; }
/** One counter on the quay. It flashes once when its number changes. */
export function Counter({ k, v, href, bad }: { k: string; v: number | string; href: string; bad?: boolean }) {
  const el = useRef<HTMLAnchorElement>(null), was = useRef(v); useEffect(() => { if (was.current === v) return; was.current = v; const e = el.current; if (!e || document.documentElement.dataset.motion !== "on") return; e.animate([{ backgroundColor: "color-mix(in srgb,var(--yellow) 55%,transparent)" }, { backgroundColor: "transparent" }], { duration: 1400, easing: "ease-out" }); }, [v]);
  return <Link ref={el} href={href} className="flex h-full items-baseline justify-between gap-2 px-3 py-2.5 hover:bg-sunk xl:block xl:px-4"><span className={cn("print order-2 block text-[2.1rem] leading-none xl:text-[2.7rem]", bad && Number(v) > 0 && "text-bad", !v && "text-muted")}><Roll n={v} /></span><span className="block text-[.95rem] leading-snug xl:mt-1">{k}</span></Link>;
}
