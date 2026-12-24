"use client";
import { motion } from "motion/react";
import { FAIL_REASONS, STATUS_LABELS, type OrderEventDTO, type OrderStatus } from "@/contract";
import { cn } from "@/lib/cn";
import { Icon } from "../ui/icons";
import { ACTOR_LABELS } from "./labels";
import { statusTone } from "./bits";
import { fmtDate } from "./format";
import { useL } from "./provider";

const MAIN: OrderStatus[] = ["confirmed", "assigned", "picked_up", "in_transit", "out_for_delivery", "delivered"];
/** The road still ahead, so the reader sees what comes next and not only what happened. */
function ahead(s: OrderStatus): OrderStatus[] { if (["delivered", "returned", "cancelled"].includes(s)) return []; if (s === "returning") return ["returned"]; if (s === "delivery_failed") return []; if (s === "rescheduled") return ["out_for_delivery", "delivered"]; if (s === "draft") return MAIN; return MAIN.slice(MAIN.indexOf(s === "offering" ? "confirmed" : s) + 1); }
const noteOf = (n: string | null, l: string) => { if (!n) return null; const r = Object.values(FAIL_REASONS).find((x) => x.en === n), k: Record<string, string> = { "Assigned by dispatch": "أسندته غرفة التوزيع", Reassigned: "نُقل إلى سائق آخر", "No driver accepted": "لم يقبله سائق بعد" }; return l === "en" ? n : (r?.ar ?? k[n] ?? n); };
/** Dispatch may ask driver after driver for hours. The reader needs that once, with a count, not twenty identical stamps. */
function fold(events: OrderEventDTO[]): (OrderEventDTO & { tries?: number })[] {
  const out: (OrderEventDTO & { tries?: number })[] = [];
  for (const e of events) { const p = out.at(-1), again = p?.to === "offering" && (e.to === "offering" || (e.to === "confirmed" && e.note === "No driver accepted")); if (again) out[out.length - 1] = { ...p!, at: e.at, tries: (p!.tries ?? 1) + (e.to === "offering" ? 1 : 0) }; else out.push(e); }
  return out;
}
/** Each event is a stamp on the form. The newest one lands; later steps are empty boxes waiting for theirs. */
export function Timeline({ events: all, status, country }: { events: OrderEventDTO[]; status: OrderStatus; country?: string }) {
  const { l, t } = useL(), events = fold(all), last = events.length - 1;
  return (
    <ol className="relative">
      {events.map((e, i) => { const tone = statusTone(e.to), now = i === last, c = { ok: "text-ok", warn: "text-warn", bad: "text-bad", move: "text-carbon", idle: "text-muted" }[tone]; return (
        <li key={e.id} className="relative flex gap-4 pb-5">
          {(i < last || ahead(status).length > 0) && <span aria-hidden="true" className={cn("absolute bottom-0 start-[21px] top-11 w-0", i < last ? "border-s-2 border-carbon" : "border-s-2 border-dashed border-line")} />}
          <motion.span key={`${e.id}-${now}`} initial={now ? { scale: 1.9, rotate: -16, opacity: 0 } : false} animate={{ scale: 1, rotate: now ? -5 : 0, opacity: 1 }} transition={{ type: "spring", stiffness: 520, damping: 24, delay: now ? 0.15 : 0 }} className={cn("grid size-11 shrink-0 place-items-center border-[2.5px] border-current", c, now && "outline-1 outline-offset-2 outline-current")}><Icon name={tone === "bad" ? "alert" : tone === "idle" && e.to === "cancelled" ? "close" : tone === "warn" ? "returns" : "check"} /></motion.span>
          <div className="min-w-0 pt-0.5"><div className={cn("font-semibold", now && "text-[1.08rem]")}>{t(STATUS_LABELS[e.to])}</div><div className="text-[.94rem] text-muted"><time dateTime={e.at}>{fmtDate(e.at, l, "full", country)}</time>{ACTOR_LABELS[e.actor] && <> · {t(ACTOR_LABELS[e.actor]!)}</>}</div>{(e.tries ?? 1) > 1 && <p className="mt-1">{t({ ar: `سألنا السائقين القريبين ${e.tries! > 10 ? `${e.tries} مرة` : e.tries === 2 ? "مرتين" : `${e.tries} مرات`}، ونواصل البحث.`, en: `Nearby drivers asked ${e.tries} times so far.` })}</p>}{e.note && <p className="mt-1">{noteOf(e.note, l)}</p>}</div>
        </li>); })}
      {ahead(status).map((s, i, a) => <li key={s} className="relative flex gap-4 pb-4 text-muted">{i < a.length - 1 && <span aria-hidden="true" className="absolute bottom-0 start-[21px] top-11 border-s-2 border-dashed border-line" />}<span aria-hidden="true" className="size-11 shrink-0 border-2 border-dashed border-line" /><div className="pt-2">{t(STATUS_LABELS[s])}<span className="sr-only">{t({ ar: "، لم يحدث بعد", en: ", not yet" })}</span></div></li>)}
    </ol>
  );
}
