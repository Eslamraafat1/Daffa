"use client";
import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { STATUS_LABELS } from "@/contract/status";
import { cn, pick, type L } from "@/lib/cn";
import { Bars } from "../ui/barcode";
import { Icon } from "../ui/icons";
export type Chapter = { id: string; name: L; status: "created" | "organised" | "assigned" | "picked_up" | "in_transit" | "out_for_delivery" | "delivered" };
export const STUB_STATUS: Record<Chapter["status"], L> = { created: { ar: "أُنشئ الطلب", en: "Created" }, organised: { ar: "نُظِّم", en: "Organised" }, assigned: STATUS_LABELS.assigned, picked_up: STATUS_LABELS.picked_up, in_transit: STATUS_LABELS.in_transit, out_for_delivery: STATUS_LABELS.out_for_delivery, delivered: STATUS_LABELS.delivered };
const ABC = "23456789ABCDEFGHJKMNPQRSTVWXYZ";
/** The page is one shipment. This stub is its waybill: scroll is progress, in both directions. */
export function Stub({ chapters }: { chapters: Chapter[] }) {
  const t = useTranslations("stub"), l = useLocale(), [open, setOpen] = useState(false), [cur, setCur] = useState(0), [code, setCode] = useState("DF7K4M9QXT2R"), pct = useRef<HTMLSpanElement>(null), bar = useRef<HTMLSpanElement>(null), bar2 = useRef<HTMLSpanElement>(null), root = useRef<HTMLDivElement>(null);
  useEffect(() => { const r = crypto.getRandomValues(new Uint8Array(10)), c = `DF${[...r].map((b) => ABC[b % 30]).join("")}`; setCode(c); }, []);
  useEffect(() => {
    let raf = 0, last = -1;
    const f = () => { raf = 0; const end = document.getElementById("delivered"), max = end ? end.offsetTop + end.offsetHeight - innerHeight : document.documentElement.scrollHeight - innerHeight, p = Math.max(0, Math.min(1, scrollY / Math.max(1, max))), v = Math.round(p * 100); if (v !== last) { last = v; if (pct.current) pct.current.textContent = `${v}%`; }
      for (const b of [bar.current, bar2.current]) if (b) b.style.transform = `${b === bar.current ? "scaleY" : "scaleX"}(${p})`;
      let k = 0; chapters.forEach((c, i) => { const el = document.getElementById(c.id); if (el && el.getBoundingClientRect().top < innerHeight * 0.5) k = i; }); setCur(k); if (root.current) root.current.style.visibility = end && end.getBoundingClientRect().top < innerHeight * 0.4 ? "hidden" : ""; };
    const on = () => { raf ||= requestAnimationFrame(f); }; if (scrollY > 0) f(); addEventListener("scroll", on, { passive: true }); addEventListener("resize", on); return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, [chapters]);
  useEffect(() => { if (!open) return; const k = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false), o = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false); addEventListener("keydown", k); addEventListener("pointerdown", o); return () => { removeEventListener("keydown", k); removeEventListener("pointerdown", o); }; }, [open]);
  const status = chapters[cur]?.status ?? "created";
  return (
    <div ref={root} className="no-print fixed inset-x-0 bottom-0 z-40 drop-shadow-[0_0_1.5px_rgb(255_255_255/.75)] md:inset-x-auto md:bottom-6 md:end-6" data-stub>
      {open && <nav aria-label={t("chapters")} className="sheet absolute bottom-full end-0 mb-2 max-h-[62vh] w-full overflow-y-auto p-2 md:w-72" data-lenis-prevent><ol>{chapters.map((c, i) => <li key={c.id}><a href={`#${c.id}`} onClick={() => setOpen(false)} aria-current={i === cur ? "step" : undefined} className={cn("flex min-h-11 items-center gap-3 rounded-sheet px-3 hover:bg-sunk", i === cur && "bg-carbon text-on-carbon hover:bg-carbon")}><span className={cn("size-2.5 rounded-full border-2 border-current", i <= cur && "bg-current")} />{pick(l, c.name)}</a></li>)}</ol></nav>}
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="perf-t relative flex w-full items-center gap-3 bg-ink px-4 pb-2.5 pt-4 text-start text-bg md:w-[12.5rem] md:flex-col md:items-stretch md:gap-1 md:px-4 md:pb-3 md:pt-4">
        <span aria-hidden className="absolute inset-y-0 start-0 hidden w-1.5 bg-bg/20 md:block"><span ref={bar} className="block h-full w-full origin-top scale-y-0 bg-yellow" /></span><span aria-hidden className="absolute inset-x-0 bottom-0 h-1 bg-bg/20 md:hidden"><span ref={bar2} className="block h-full w-full origin-left scale-x-0 bg-yellow rtl:origin-right" /></span>
        <span className="flex items-baseline justify-between gap-3"><span ref={pct} className="print min-w-[3.2ch] text-[2.1rem] font-semibold leading-none md:text-[2.7rem]" dir="ltr">0%</span><span className="hidden border border-bg/40 px-1.5 text-xs md:inline">{t("sim")}</span></span>
        <span className="min-w-0 flex-1 truncate font-semibold" aria-live="off">{pick(l, STUB_STATUS[status])}</span>
        <span className="hidden items-center justify-between md:flex"><span className="print text-base tracking-wide text-bg/80" dir="ltr" suppressHydrationWarning>{code}</span></span>
        <span className="sr-only">{t("open")}</span>
        <Bars seed={code} className="h-7 w-20 opacity-90 md:h-5 md:w-full" /><Icon name={open ? "down" : "up"} className="size-4 md:absolute md:bottom-[4.35rem] md:end-4" />
      </button>
    </div>
  );
}
