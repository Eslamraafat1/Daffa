"use client";
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { cn } from "@/lib/cn";
import { Btn } from "./bits";
import { useL } from "./provider";

/** Series colours follow the parties. Everything else is carbon. */
export const SERIES = { carbon: "var(--carbon)", pink: "var(--pink)", yellow: "var(--yellow)", muted: "color-mix(in srgb,var(--ink-muted) 45%,var(--surface))", ok: "var(--ok)", warn: "var(--warn)", bad: "var(--bad)" } as const;
export type Series = { key: string; label: string; color?: keyof typeof SERIES };
export type Point = { x: string; label: string; v: Record<string, number> };
const nice = (m: number) => { if (m <= 4) return 4; const p = 10 ** Math.floor(Math.log10(m)), k = m / p; return (k <= 2 ? 2 : k <= 4 ? 4 : k <= 6 ? 6 : k <= 8 ? 8 : 10) * p; };

function Frame({ title, legend, table, children, height }: { title: string; legend?: Series[]; table: ReactNode; children: ReactNode; height?: number }) {
  const { t } = useL(), [tab, set] = useState(false);
  return <figure className="m-0"><div className="mb-2 flex min-h-10 flex-wrap items-center gap-x-5 gap-y-1">{legend && legend.length > 1 && <ul className="flex flex-wrap gap-x-5 text-[.93rem]">{legend.map((s) => <li key={s.key} className="flex items-center gap-2"><span aria-hidden="true" className="size-3" style={{ background: SERIES[s.color ?? "carbon"] }} />{s.label}</li>)}</ul>}<Btn kind="quiet" className="ms-auto text-muted" aria-pressed={tab} onClick={() => set(!tab)}>{tab ? t({ ar: "اعرض الرسم", en: "Show chart" }) : t({ ar: "اعرض الجدول", en: "Show table" })}</Btn></div>{tab ? <div className="overflow-auto" style={{ maxHeight: height }}>{table}</div> : children}<figcaption className="sr-only">{title}</figcaption></figure>;
}
function Table({ points, series, fmt, head }: { points: Point[]; series: Series[]; fmt: (n: number) => ReactNode; head: string }) { return <table className="dt"><thead><tr><th scope="col">{head}</th>{series.map((s) => <th key={s.key} scope="col" className="num">{s.label}</th>)}</tr></thead><tbody>{points.map((p) => <tr key={p.x}><td>{p.label}</td>{series.map((s) => <td key={s.key} className="num">{fmt(p.v[s.key] ?? 0)}</td>)}</tr>)}</tbody></table>; }

/** Columns or lines over time. Time runs in reading direction, so it mirrors in Arabic. Arrow keys move the reading line. */
export function TimeChart({ points, series, kind = "bars", fmt = String, axis, title, head, height = 220 }: { points: Point[]; series: Series[]; /** bars = stacked columns; lines = one line per series; wave = the same lines as a tide, with the last point alive. */ kind?: "bars" | "lines" | "wave"; fmt?: (n: number) => string; axis?: (n: number) => string; title: string; head: string; height?: number }) {
  const { rtl } = useL(), box = useRef<HTMLDivElement>(null), [W, setW] = useState(720), H = height, pad = { t: 12, b: 28, s: 44 }, n = points.length, [hi, setHi] = useState<number | null>(null), svg = useRef<SVGSVGElement>(null), clip = useId();
  const total = (p: Point) => kind === "bars" ? series.reduce((a, s) => a + (p.v[s.key] ?? 0), 0) : Math.max(...series.map((s) => p.v[s.key] ?? 0)), max = nice(Math.max(0, ...points.map(total))), iw = W - pad.s - 6, ih = H - pad.t - pad.b, band = iw / Math.max(1, n);
  const X = (i: number) => { const x = pad.s + band * (i + 0.5); return rtl ? W - x : x; }, Y = (v: number) => pad.t + ih * (1 - v / max), bw = Math.min(24, Math.max(2, band - Math.min(4, band * 0.3))), step = Math.max(1, Math.ceil(n / Math.max(2, Math.floor(W / 74))));
  /** Level at every point, so the curve never dips below a real value. */
  const curve = (k: string) => points.map((p, i) => { const x = X(i), y = Y(p.v[k] ?? 0); if (!i) return `M${x} ${y}`; const m = (X(i - 1) + x) / 2; return `C${m} ${Y(points[i - 1]!.v[k] ?? 0)} ${m} ${y} ${x} ${y}`; }).join("");
  // Drawn at real size, so type and strokes stay the same in a narrow panel.
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(Math.max(240, Math.round(el.clientWidth)))); ro.observe(el); return () => ro.disconnect(); }, []);
  const at = (cx: number) => { const r = svg.current!.getBoundingClientRect(), x = ((cx - r.left) / r.width) * W, i = Math.floor(((rtl ? W - x : x) - pad.s) / band); setHi(i >= 0 && i < n ? i : null); };
  return (
    <Frame title={title} legend={series} height={H + 40} table={<Table points={points} series={series} fmt={fmt} head={head} />}>
      <div ref={box} className="relative">
        <svg ref={svg} height={H} viewBox={`0 0 ${W} ${H}`} className="block w-full touch-pan-y overflow-visible outline-offset-4" role="img" aria-label={title} tabIndex={0} onPointerMove={(e) => at(e.clientX)} onPointerDown={(e) => at(e.clientX)} onPointerLeave={() => setHi(null)} onBlur={() => setHi(null)} onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); setHi((h) => Math.max(0, Math.min(n - 1, (h ?? (d * (rtl ? -1 : 1) > 0 ? -1 : n)) + d * (rtl ? -1 : 1)))); } }}>
          <clipPath id={clip}><rect x="0" y={pad.t - 6} width={W} height={ih + 6} /></clipPath>
          {[0, 0.25, 0.5, 0.75, 1].map((f) => <g key={f}><line x1={rtl ? 6 : pad.s} x2={rtl ? W - pad.s : W - 6} y1={Y(max * f)} y2={Y(max * f)} stroke={f ? "var(--line)" : "var(--ink)"} strokeWidth={f ? 1 : 1.5} />{f % 0.5 === 0 && <text x={rtl ? W - pad.s + 8 : pad.s - 8} y={Y(max * f) + 4} textAnchor={rtl ? "start" : "end"} direction="ltr" fontSize="12.5" fill="var(--ink-muted)">{(axis ?? fmt)(max * f)}</text>}</g>)}
          {hi !== null && <rect x={X(hi) - band / 2} y={pad.t} width={band} height={ih} fill="var(--ink)" opacity=".07" />}
          <g clipPath={`url(#${clip})`}>{kind === "bars" ? points.map((p, i) => { let acc = 0; const parts = series.filter((s) => (p.v[s.key] ?? 0) > 0); return parts.map((s, k) => { const v = p.v[s.key]!, y1 = Y(acc), y0 = Y(acc + v); acc += v; const h = Math.max(1, y1 - y0 - (k ? 2 : 0)), top = k === parts.length - 1, r = top ? Math.min(3, bw / 2, h) : 0, x = X(i) - bw / 2; return <path key={s.key} className="c-bar" style={{ "--i": i } as CSSProperties} d={`M${x} ${y0 + h}V${y0 + r}q0 ${-r} ${r} ${-r}H${x + bw - r}q${r} 0 ${r} ${r}V${y0 + h}z`} fill={SERIES[s.color ?? "carbon"]} />; }); })
            : series.map((s) => <g key={s.key}>{kind === "wave" && n > 1 && <path className="c-fill" d={`${curve(s.key)}V${Y(0)}H${X(0)}z`} fill={SERIES[s.color ?? "carbon"]} opacity=".22" />}<path pathLength={1} className="c-line" d={kind === "wave" ? curve(s.key) : points.map((p, i) => `${i ? "L" : "M"}${X(i)} ${Y(p.v[s.key] ?? 0)}`).join("")} fill="none" stroke={SERIES[s.color ?? "carbon"]} strokeWidth={kind === "wave" ? 3 : 2.2} strokeLinejoin="round" strokeLinecap={kind === "wave" ? "butt" : "round"} /></g>)}</g>
          {kind === "wave" && n > 0 && series.map((s) => <g key={s.key}><circle className="c-now" cx={X(n - 1)} cy={Y(points[n - 1]!.v[s.key] ?? 0)} r="5" fill={SERIES[s.color ?? "carbon"]} /><circle cx={X(n - 1)} cy={Y(points[n - 1]!.v[s.key] ?? 0)} r="5" fill={SERIES[s.color ?? "carbon"]} stroke="var(--surface)" strokeWidth="2" /></g>)}
          {kind !== "bars" && hi !== null && series.map((s) => <circle key={s.key} cx={X(hi)} cy={Y(points[hi]!.v[s.key] ?? 0)} r="5" fill={SERIES[s.color ?? "carbon"]} stroke="var(--surface)" strokeWidth="2" />)}
          {points.map((p, i) => i % step === 0 && <text key={p.x} x={X(i)} y={H - 8} textAnchor="middle" fontSize="12.5" fill="var(--ink-muted)">{p.label}</text>)}
        </svg>
        {hi !== null && points[hi] && <div role="status" className="pointer-events-none absolute top-0 z-10 min-w-32 -translate-x-1/2 bg-ink px-3 py-2 text-[.92rem] text-bg" style={{ left: `clamp(4.5rem, ${(X(hi) / W) * 100}%, calc(100% - 4.5rem))` }}><div className="opacity-80">{points[hi].label}</div>{series.map((s) => <div key={s.key} className="flex items-center justify-between gap-4"><span className="flex items-center gap-1.5">{series.length > 1 && <span aria-hidden="true" className="size-2.5" style={{ background: SERIES[s.color ?? "carbon"] }} />}{s.label}</span><b className="tabular-nums">{fmt(points[hi]!.v[s.key] ?? 0)}</b></div>)}</div>}
      </div>
    </Frame>
  );
}
/** Ranked horizontal bars with the value at the tip. The list is its own table. */
export function RankBars({ rows, fmt = String, color = "carbon", label }: { rows: { id: string; label: ReactNode; value: number; note?: string }[]; fmt?: (n: number) => ReactNode; color?: keyof typeof SERIES; label: string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return <ul aria-label={label} className="space-y-3">{rows.map((r, i) => <li key={r.id} title={r.note}><div className="mb-1 flex items-baseline justify-between gap-3"><span className="min-w-0 truncate">{r.label}</span><span className="font-semibold tabular-nums">{fmt(r.value)}</span></div><div className="h-2.5 bg-sunk"><div className="c-grow h-full rounded-e-[3px]" style={{ width: r.value > 0 ? `${Math.max(1, (r.value / max) * 100)}%` : 0, background: SERIES[color], "--i": i } as CSSProperties} /></div></li>)}</ul>;
}
/** One whole split into named parts. */
export function SplitBar({ parts, fmt = String, label }: { parts: { id: string; label: string; value: number; color: keyof typeof SERIES }[]; fmt?: (n: number) => ReactNode; label: string }) {
  const sum = parts.reduce((a, p) => a + Math.max(0, p.value), 0) || 1, on = parts.filter((p) => p.value > 0);
  return <div><div role="img" aria-label={`${label}: ${on.map((p) => `${p.label} ${Math.round((p.value / sum) * 100)}%`).join("، ")}`} className="c-grow flex h-4 gap-0.5 bg-sunk">{on.map((p) => <div key={p.id} title={`${p.label} ${Math.round((p.value / sum) * 100)}%`} className="min-w-1 first:rounded-s-[3px] last:rounded-e-[3px]" style={{ flexGrow: p.value, flexBasis: 0, background: SERIES[p.color] }} />)}</div><ul className="mt-3 flex flex-wrap gap-x-6 gap-y-1.5">{parts.map((p) => <li key={p.id} className="flex items-center gap-2"><span aria-hidden="true" className="size-3" style={{ background: SERIES[p.color] }} /><span className="text-muted">{p.label}</span><b className="tabular-nums">{fmt(p.value)}</b></li>)}</ul></div>;
}
export function Spark({ values, className, label }: { values: number[]; className?: string; label: string }) { const { rtl } = useL(), m = Math.max(1, ...values), n = values.length; return <svg viewBox="0 0 100 24" preserveAspectRatio="none" role="img" aria-label={label} className={cn("h-6 w-24 overflow-visible", rtl && "-scale-x-100", className)}><path d={values.map((v, i) => `${i ? "L" : "M"}${(i / Math.max(1, n - 1)) * 100} ${22 - (v / m) * 20}`).join("")} fill="none" stroke="var(--carbon)" strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinejoin="round" /></svg>; }
/** How full something is against its limit. Turns to a warning near the end. */
export function Meter({ value, max, label, note }: { value: number; max: number; label: string; note?: ReactNode }) { const p = max > 0 ? Math.min(1, value / max) : 0; return <div><div role="meter" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value} className="h-2.5 bg-sunk"><div className={cn("c-grow h-full rounded-e-[3px]", p >= 1 ? "bg-bad" : p > 0.8 ? "bg-warn" : "bg-carbon")} style={{ width: `${p * 100}%` }} /></div>{note && <div className="mt-1 text-[.92rem] text-muted">{note}</div>}</div>; }
