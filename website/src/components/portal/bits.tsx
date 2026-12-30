"use client";
import { useEffect, useId, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CURRENCIES, STATUS_LABELS, type Currency, type OrderStatus } from "@/contract";
import { cn, type L } from "@/lib/cn";
import { errText } from "@/lib/api";
import { Link, usePathname } from "@/i18n/routing";
import { Vehicle } from "../site/vehicle";
import { Icon, type IconName } from "../ui/icons";
import { Dialog } from "../shell/dialog";
import { toast } from "../shell/toast";
import { ago, fmtDate, money } from "./format";
import { useL } from "./provider";

/* ---------- page furniture ---------- */
const RIDES = ["car", "van", "bike"] as const;
export function PageHead({ title, lead, back, actions, meta }: { title: ReactNode; lead?: ReactNode; back?: { href: string; label: string }; actions?: ReactNode; meta?: ReactNode }) {
  const path = usePathname();
  return (
    <header className="relative mb-6 flex flex-wrap items-end gap-x-6 gap-y-4 border-b-[3px] border-ink pb-9">
      <div className="min-w-0 flex-1 basis-72">
        {back && <Link href={back.href} className="mb-1.5 inline-flex items-center gap-1.5 text-[.925rem] font-medium text-muted hover:text-carbon"><Icon name="arrow" className="size-4 -scale-x-100 rtl:scale-x-100" />{back.label}</Link>}
        <h1 className="font-display text-[1.65rem] font-extrabold leading-[1.45] ltr:leading-tight ltr:tracking-[-.03em] md:text-[2.05rem]">{title}</h1>
        {lead && <p className="mt-1 max-w-[62ch] text-muted">{lead}</p>}
        {meta}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
      <span aria-hidden="true" className="head-road no-print"><i><Vehicle kind={RIDES[path.length % 3]!} /></i></span>
    </header>
  );
}
/** A sheet of the ledger: ruled title line, optional side action, body flush to the rules when `flush`. */
export function Panel({ title, note, side, children, className, flush, copy, id }: { title?: ReactNode; note?: ReactNode; side?: ReactNode; children: ReactNode; className?: string; flush?: boolean; /** Tints the title line by party. */ copy?: "pink" | "yellow" | "carbon"; id?: string }) {
  const h = useId();
  return (
    <section id={id} aria-labelledby={title ? h : undefined} className={cn("p-sheet min-w-0 rounded-sheet bg-surface", className)}>
      {title && <div className={cn("flex min-h-13 flex-wrap items-center gap-x-4 gap-y-1 rounded-t-sheet px-5 py-2.5", copy ? `copy-${copy}` : "border-b border-line")}><h2 id={h} className="text-[1.06rem] font-semibold">{title}</h2>{note && <span className="text-[.925rem] text-muted">{note}</span>}{side && <div className="ms-auto flex items-center gap-2">{side}</div>}</div>}
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}
export function Btn({ busy, icon, kind = "line", size = "sm", className, children, href, ...p }: { busy?: boolean; icon?: IconName; kind?: "primary" | "line" | "quiet" | "bad"; size?: "sm" | "md"; href?: string } & Omit<ComponentProps<"button">, "ref">) {
  const c = cn("btn", size === "sm" && "btn-sm", { primary: "btn-primary", line: "btn-line", quiet: "hover:bg-sunk", bad: "bg-bad text-surface hover:opacity-90" }[kind], (busy || p.disabled) && "opacity-55", className), inner = <>{busy ? <Spinner /> : icon && <Icon name={icon} className="size-[1.15rem]" />}{children}</>;
  if (href) return <Link href={href} className={c}>{inner}</Link>;
  return <button type="button" {...p} disabled={p.disabled || busy} aria-busy={busy || undefined} className={c}>{inner}</button>;
}
export const Spinner = () => <span aria-hidden="true" className="inline-block size-4 shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent" />;
export function IconBtn({ icon, label, className, flip, ...p }: { icon: IconName; label: string; flip?: boolean } & ComponentProps<"button">) { return <button type="button" aria-label={label} title={label} {...p} className={cn("grid size-10 shrink-0 place-items-center rounded-sheet hover:bg-sunk disabled:opacity-40", className)}><Icon name={icon} flip={flip} /></button>; }

/* ---------- data in text ---------- */
export function Money({ minor, currency, className, sign }: { minor: number; currency: Currency; className?: string; /** Show + on credits. */ sign?: boolean }) {
  const { l } = useL(), n = <bdi dir="ltr">{sign && minor > 0 ? "+" : ""}{money(minor, currency, l, { symbol: false })}</bdi>, c = <span className="text-[.86em] opacity-80">{CURRENCIES[currency][l === "en" ? "en" : "ar"]}</span>;
  return <span className={cn("whitespace-nowrap tabular-nums", className)}>{l === "en" ? <>{c} {n}</> : <>{n} {c}</>}</span>;
}
export function Code({ children, className }: { children: ReactNode; className?: string }) { return <bdi dir="ltr" className={cn("print whitespace-nowrap text-[1.42em] font-semibold leading-none", className)}>{children}</bdi>; }
export function Ltr({ children, className }: { children: ReactNode; className?: string }) { return <bdi dir="ltr" className={className}>{children}</bdi>; }
/** Relative time that keeps itself current; the exact local time is on hover and for screen readers. */
export function Ago({ at, country }: { at: string; country?: string }) { const { l } = useL(), [now, set] = useState<number | null>(null); useEffect(() => { set(Date.now()); const id = setInterval(() => set(Date.now()), 30_000); return () => clearInterval(id); }, []); const full = fmtDate(at, l, "full", country); return <time dateTime={at} title={full}>{now ? ago(at, l, now) : full}</time>; }
export function CopyBtn({ text, label }: { text: string; label: L }) {
  const { t } = useL(), [ok, set] = useState(false);
  return <IconBtn icon={ok ? "check" : "copy"} label={t(label)} onClick={async () => { try { await navigator.clipboard.writeText(text); set(true); setTimeout(() => set(false), 1600); toast(t({ ar: "نُسخ", en: "Copied" })); } catch { toast(t({ ar: "المتصفح منع النسخ. حدّد النص وانسخه يدويًا.", en: "The browser blocked copying. Select the text and copy it." }), true); } }} />;
}
/** Label and value rows with a dotted leader, like a printed form. */
export function Rows({ rows, className }: { rows: (false | "" | null | undefined | { k: ReactNode; v: ReactNode; strong?: boolean })[]; className?: string }) {
  return <dl className={cn("space-y-2", className)}>{rows.map((r, i) => r && <div key={i} className={cn("flex items-baseline gap-2", r.strong && "border-t-2 border-ink pt-2.5 font-semibold")}><dt className={r.strong ? "" : "text-muted"}>{r.k}</dt><span aria-hidden="true" className="min-w-4 flex-1 translate-y-[-.25em] border-b border-dotted border-ink-muted/60" /><dd className="min-w-0 text-end">{r.v}</dd></div>)}</dl>;
}
/** One number that matters, set large. Not a card: put it on a sheet, beside others, ruled apart. */
export function Figure({ label, value, note, className }: { label: ReactNode; value: ReactNode; note?: ReactNode; className?: string }) { return <div className={cn("min-w-0", className)}><div className="text-[.95rem] text-muted">{label}</div><div className="mt-0.5 font-display text-[1.7rem] font-bold leading-[1.5] ltr:leading-tight ltr:tracking-[-.02em]">{value}</div>{note && <div className="text-[.9rem] text-muted">{note}</div>}</div>; }

/* ---------- status ---------- */
const STAGE: Record<OrderStatus, number> = { draft: 0, confirmed: 1, offering: 1, assigned: 2, picked_up: 3, in_transit: 4, out_for_delivery: 5, delivered: 6, delivery_failed: 5, rescheduled: 4, returning: 3, returned: 6, cancelled: 0 };
export const statusTone = (s: OrderStatus): "ok" | "warn" | "bad" | "move" | "idle" => s === "delivered" ? "ok" : s === "delivery_failed" ? "bad" : ["returning", "returned", "rescheduled"].includes(s) ? "warn" : ["cancelled", "draft"].includes(s) ? "idle" : "move";
const TONE = { ok: "text-ok", warn: "text-warn", bad: "text-bad", move: "text-carbon", idle: "text-muted" };
/** Six punched cells filled as far as the parcel has travelled. The word always carries the meaning. */
export function StatusMark({ status, className }: { status: OrderStatus; className?: string }) {
  const { t } = useL(), n = STAGE[status], tone = statusTone(status);
  return <span className={cn("inline-flex items-center gap-2 whitespace-nowrap font-medium", className)}><svg viewBox="0 0 34 10" className={cn("h-2.5 w-[34px] shrink-0 rtl:-scale-x-100", TONE[tone])} aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <rect key={i} x={i * 5.8 + 0.6} y=".6" width="4" height="8.8" fill={i < n ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.1" opacity={i < n ? 1 : 0.45} />)}</svg><span className={cn(status === "cancelled" && "line-through decoration-2", tone === "bad" && "text-bad")}>{t(STATUS_LABELS[status])}</span></span>;
}
/** Any other state (payout, ticket, document): a square and a word. */
export function Mark({ tone, children }: { tone: keyof typeof TONE; children: ReactNode }) { return <span className="inline-flex items-center gap-2 whitespace-nowrap font-medium"><span aria-hidden="true" className={cn("size-2.5 shrink-0", tone === "idle" ? "border-[1.5px] border-current text-muted" : `bg-current ${TONE[tone]}`)} />{children}</span>; }

/* ---------- empty, error, loading ---------- */
/** A blank waybill waiting to be filled. */
export function Empty({ title, body, action, icon = "parcel", compact }: { title: ReactNode; body?: ReactNode; action?: ReactNode; icon?: IconName; compact?: boolean }) {
  return <div className={cn("flex flex-col items-start gap-5 px-5 sm:flex-row sm:items-center sm:px-8", compact ? "py-7" : "py-12")}><div aria-hidden="true" className="relative grid h-24 w-32 shrink-0 place-items-center border-2 border-dashed border-line text-muted"><Icon name={icon} className="size-9" /><span className="absolute inset-x-3 bottom-2.5 h-px bg-line" /><span className="absolute inset-x-3 top-2.5 h-px bg-line" /></div><div><p className="font-display text-xl font-bold leading-relaxed">{title}</p>{body && <p className="mt-1 max-w-[52ch] text-muted">{body}</p>}{action && <div className="mt-4 flex flex-wrap gap-2.5">{action}</div>}</div></div>;
}
export function ErrorState({ error, retry }: { error: unknown; retry?: () => void }) { const { l, t } = useL(); return <div role="alert" className="flex flex-wrap items-center gap-4 border-s-4 border-bad px-5 py-6"><Icon name="alert" className="size-7 text-bad" /><p className="min-w-0 flex-1 basis-60 font-medium">{errText(error, l)}</p>{retry && <Btn icon="returns" onClick={retry}>{t({ ar: "أعد المحاولة", en: "Try again" })}</Btn>}</div>; }
export function Loading({ rows = 6, className }: { rows?: number; className?: string }) { const { t } = useL(); return <div role="status" className={cn("space-y-3 p-5", className)}><span className="sr-only">{t({ ar: "جارٍ التحميل", en: "Loading" })}</span>{Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-7" style={{ width: `${100 - ((i * 13) % 34)}%` }} />)}</div>; }
/** Wraps a query: loading, error and data in one place. */
export function Load<T>({ q, children, rows, className }: { q: { data: T | undefined; error: unknown; isPending: boolean; refetch: () => unknown }; children: (d: T) => ReactNode; rows?: number; className?: string }) { if (q.data !== undefined) return <>{children(q.data)}</>; if (q.error) return <ErrorState error={q.error} retry={() => void q.refetch()} />; return <Loading rows={rows} className={className} />; }

/* ---------- tabs ---------- */
export type Tab<K extends string> = { id: K; label: ReactNode; count?: number };
export function Tabs<K extends string>({ tabs, value, onChange, label, className, end }: { tabs: Tab<K>[]; value: K; onChange: (k: K) => void; label: string; className?: string; end?: ReactNode }) {
  const id = useId(), { rtl } = useL(), box = useRef<HTMLDivElement>(null);
  const key = (e: React.KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const i = tabs.findIndex((x) => x.id === value), n = tabs[(i + d * (rtl ? -1 : 1) + tabs.length) % tabs.length]!; onChange(n.id); box.current?.querySelector<HTMLElement>(`[data-tab="${n.id}"]`)?.focus(); };
  return <div className={cn("flex items-end border-b border-line", className)}><div ref={box} role="tablist" aria-label={label} onKeyDown={key} className="flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">{tabs.map((x) => { const on = x.id === value; return <button key={x.id} type="button" role="tab" data-tab={x.id} aria-selected={on} tabIndex={on ? 0 : -1} onClick={() => onChange(x.id)} className={cn("relative flex min-h-11 shrink-0 items-center gap-2 whitespace-nowrap px-3.5 text-[.975rem] font-medium -outline-offset-2", on ? "text-ink" : "text-muted hover:text-ink")}>{x.label}{x.count !== undefined && <span className="text-[.94em] tabular-nums text-muted">{x.count}</span>}{on && <motion.span layoutId={id} aria-hidden="true" className="absolute inset-x-2 bottom-0 h-[3px] bg-ink" transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} />}</button>; })}</div>{end}</div>;
}

/* ---------- dialogs ---------- */
export function Modal({ open, onClose, title, children, foot, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; foot?: ReactNode; wide?: boolean }) {
  const { t } = useL(); if (!open) return null;
  return <Dialog label={title} onClose={onClose} className={cn("sheet m-auto max-h-[90svh] w-[min(100vw-1.5rem,var(--w))] overflow-visible bg-surface p-0 text-ink backdrop:bg-[#0B0E24]/60 motion:animate-[p-in_.22s_ease-out]", wide ? "[--w:46rem]" : "[--w:32rem]")}><div className="flex max-h-[90svh] flex-col"><div className="flex items-center gap-3 border-b-2 border-ink px-5 py-3"><h2 className="flex-1 font-display text-lg font-bold leading-relaxed">{title}</h2><IconBtn icon="close" label={t({ ar: "إغلاق", en: "Close" })} onClick={onClose} className="-me-2" /></div><div className="min-h-0 overflow-y-auto p-5">{children}</div>{foot && <div className="tear flex flex-wrap gap-2.5 px-5 py-4">{foot}</div>}</div></Dialog>;
}
/** Says exactly what will happen, on the button too. `type` asks the person to type a word before something irreversible. */
export function Confirm({ open, onClose, onYes, title, body, yes, bad, busy, type, children }: { open: boolean; onClose: () => void; onYes: () => void; title: string; body?: ReactNode; yes: string; bad?: boolean; busy?: boolean; type?: string; children?: ReactNode }) {
  const { t } = useL(), [v, set] = useState(""); useEffect(() => { if (!open) set(""); }, [open]);
  return <Modal open={open} onClose={onClose} title={title} foot={<><Btn kind={bad ? "bad" : "primary"} busy={busy} disabled={!!type && v.trim() !== type} onClick={onYes}>{yes}</Btn><Btn kind="quiet" onClick={onClose}>{t({ ar: "تراجع", en: "Go back" })}</Btn></>}>{body && <div className="text-[1.02rem]">{body}</div>}{children}{type && <label className="mt-4 block font-medium">{t({ ar: `اكتب «${type}» للتأكيد`, en: `Type “${type}” to confirm` })}<input className="field mt-1.5" value={v} onChange={(e) => set(e.target.value)} autoComplete="off" /></label>}</Modal>;
}
/** Slides from the reading end on desktop and from the bottom on a phone. */
export function Drawer({ open, onClose, title, children, foot }: { open: boolean; onClose: () => void; title: string; children: ReactNode; foot?: ReactNode }) {
  const { t, rtl } = useL(); if (!open) return null;
  return <Dialog label={title} onClose={onClose} className="fixed inset-x-0 bottom-0 top-auto m-0 max-h-[88svh] w-full max-w-none bg-surface p-0 text-ink backdrop:bg-[#0B0E24]/60 sm:inset-y-0 sm:start-auto sm:end-0 sm:h-svh sm:max-h-none sm:w-[27rem]"><motion.div initial={{ opacity: 0, x: rtl ? -24 : 24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.22 }} className="flex max-h-[88svh] flex-col sm:h-full sm:max-h-none"><div className="flex items-center gap-3 border-b-2 border-ink px-5 py-3"><h2 className="flex-1 font-display text-lg font-bold leading-relaxed">{title}</h2><IconBtn icon="close" label={t({ ar: "إغلاق", en: "Close" })} onClick={onClose} className="-me-2" /></div><div className="min-h-0 flex-1 overflow-y-auto">{children}</div>{foot && <div className="tear px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))]">{foot}</div>}</motion.div></Dialog>;
}
/** Height-animated disclosure for optional parts of a form. */
export function Fold({ open, children }: { open: boolean; children: ReactNode }) { return <AnimatePresence initial={false}>{open && <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.2, 0.8, 0.2, 1] }} className="overflow-clip">{children}</motion.div>}</AnimatePresence>; }
export function Note({ tone = "move", children }: { tone?: "move" | "warn" | "bad" | "ok"; children: ReactNode }) { return <div className={cn("border-s-4 bg-sunk px-4 py-3", { move: "border-carbon", warn: "border-warn", bad: "border-bad", ok: "border-ok" }[tone])}>{children}</div>; }
