import type { ReactNode } from "react";
import { PAGE_ANSWERS, type PageKey } from "@/content/answers";
import { Link } from "@/i18n/routing";
import { cn, pick, type L } from "@/lib/cn";
import { faqLd, JsonLd } from "@/lib/seo";
import { Bars } from "../ui/barcode";
import { Icon } from "../ui/icons";
import { Vehicle } from "./vehicle";
const GROUND: Partial<Record<PageKey, string>> = { merchants: "copy-pink", drivers: "copy-yellow", pricing: "copy-carbon on-carbon", platform: "copy-carbon on-carbon", about: "copy-yellow", track: "copy-pink", "how-it-works": "copy-carbon on-carbon", app: "copy-carbon on-carbon", services: "copy-pink", coverage: "copy-yellow" };
/** The direct answer: question as heading, 40 to 60 words, then the terms it uses. A waybill that swings down flat as it arrives. */
export function Answer({ k, l, className }: { k: PageKey; l: string; className?: string }) {
  const a = PAGE_ANSWERS[k];
  return (
    <section aria-labelledby={`${k}-answer`} className={cn("overflow-clip", GROUND[k], className)}>
      <div className="wrap py-[clamp(4rem,9vw,8rem)]"><div className="unfold relative bg-white text-[#11153A] shadow-[-14px_14px_0_#11153A] [--carbon:#2536D9] [--ink-muted:#4A4F75] [--ink:#11153A] [--line:#C9CEE3]">
        <div className="flex items-center justify-between gap-6 border-b-2 border-[#11153A] px-[clamp(1.2rem,3.5vw,3.2rem)] py-4"><Bars seed={k} className="h-9 w-[min(45%,15rem)]" /><p className="text-sm text-muted">{l === "ar" ? "آخر مراجعة: " : "Last reviewed: "}<time dateTime="2026-12-24">{l === "ar" ? "24 ديسمبر 2026" : "24 December 2026"}</time></p></div>
        <div className="px-[clamp(1.2rem,3.5vw,3.2rem)] py-[clamp(1.8rem,4.5vw,4rem)]"><h2 id={`${k}-answer`} className="display display-2 max-w-[18ch] text-carbon">{pick(l, a.question)}</h2><p className="mt-6 max-w-[62ch] text-[clamp(1.15rem,1.8vw,1.65rem)] leading-relaxed">{pick(l, a.answer)}</p></div>
        <dl className="grid border-t-2 border-dashed border-[#11153A] sm:grid-cols-2 lg:grid-flow-col lg:auto-cols-fr lg:grid-cols-none">{a.facts.map((f, i) => <div key={i} className="border-line px-[clamp(1.2rem,2vw,1.8rem)] py-6 max-lg:border-b lg:border-e lg:last:border-e-0"><dt className="font-display text-lg font-bold">{pick(l, f.term)}</dt><dd className="mt-1.5 text-muted">{pick(l, f.text)}</dd></div>)}</dl>
      </div></div>
    </section>
  );
}
export function Qa({ l, items, title, className }: { l: string; items: { q: L; a: L }[]; title?: L; className?: string }) {
  return (
    <section className={cn("wrap grid gap-x-16 gap-y-8 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1fr_2fr]", className)}>
      <h2 className="display display-2 self-start lg:sticky lg:top-28">{pick(l, title ?? { ar: "أسئلة تتكرّر", en: "Asked often" })}</h2>
      <div className="flap space-y-3">{items.map((x, i) => <div key={i}><details className="group bg-surface transition-colors open:bg-[#FFD43B] open:text-[#11153A]" open={i === 0}><summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 px-6 py-5 text-[clamp(1.1rem,1.6vw,1.4rem)] font-semibold [&::-webkit-details-marker]:hidden"><h3>{pick(l, x.q)}</h3><span aria-hidden className="relative size-5 shrink-0"><i className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" /><i className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-transform duration-300 group-open:rotate-90" /></span></summary><p className="max-w-[48rem] px-6 pb-7 text-lg leading-relaxed">{pick(l, x.a)}</p></details></div>)}</div>
      <JsonLd data={faqLd(l, items)} />
    </section>
  );
}
/** Closing action in the colour of whoever it speaks to. */
export function Band({ tone, title, body, href, cta, aside }: { tone: "pink" | "yellow" | "carbon"; title: string; body?: string; href: string; cta: string; aside?: ReactNode }) {
  return <section className={cn(tone === "pink" ? "copy-pink" : tone === "yellow" ? "copy-yellow" : "copy-carbon on-carbon")}><div className="perf-t h-3 w-full bg-bg [transform:scaleY(-1)]" aria-hidden /><div className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-8 pb-10 pt-[clamp(4rem,9vw,8rem)]"><div><h2 className="display display-1 max-w-[15ch]">{title}</h2>{body && <p className="mt-4 max-w-[36rem] text-lg">{body}</p>}</div><div className="flex flex-wrap items-center gap-4">{aside}<Link href={href} data-magnetic className={cn("btn text-lg", tone === "carbon" ? "bg-white text-[#1B28A8]" : "bg-[#11153A] text-white")}>{cta}<Icon name="arrow" flip /></Link></div></div><div aria-hidden className="road-end"><div className="drive"><Vehicle kind={tone === "pink" ? "bike" : tone === "yellow" ? "car" : "van"} /></div></div></section>;
}
export function DataTable({ caption, head, rows, className, num = [] }: { caption: string; head: string[]; rows: ReactNode[][]; className?: string; num?: number[] }) {
  return <div className={cn("overflow-x-auto", className)} tabIndex={0} role="region" aria-label={caption}><table className="tbl min-w-[38rem] text-[1.08rem] [&_tbody_tr]:transition-colors [&_tbody_tr:hover]:bg-[#FFD43B] [&_tbody_tr:hover]:text-[#11153A] [&_td]:py-5 [&_th]:py-5 [&_thead]:bg-[#11153A] [&_thead]:text-white [&_tbody]:bg-surface"><caption className="pb-3 text-start text-sm text-muted">{caption}</caption><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody className="flap">{rows.map((r, i) => <tr key={i}>{r.map((c, k) => k === 0 ? <th key={k} scope="row" className="!border-b !border-line !font-semibold">{c}</th> : <td key={k} className={num.includes(k) ? "tabular-nums whitespace-nowrap" : ""}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export const Note = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("border-s-4 border-carbon ps-4 text-muted", className)}>{children}</p>;
