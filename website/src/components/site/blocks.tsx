import type { ReactNode } from "react";
import { PAGE_ANSWERS, type PageKey } from "@/content/answers";
import { Link } from "@/i18n/routing";
import { cn, pick, type L } from "@/lib/cn";
import { faqLd, JsonLd } from "@/lib/seo";
import { Icon } from "../ui/icons";
/** The direct answer: question as heading, 40 to 60 words, then the terms it uses. Laid out like the fields of a waybill. */
export function Answer({ k, l, className }: { k: PageKey; l: string; className?: string }) {
  const a = PAGE_ANSWERS[k];
  return (
    <section aria-labelledby={`${k}-answer`} className={cn("bg-surface", className)}>
      <div className="wrap grid gap-x-16 gap-y-10 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1.25fr_1fr]">
        <div><h2 id={`${k}-answer`} className="display display-3">{pick(l, a.question)}</h2><p className="mt-5 text-[clamp(1.15rem,1.65vw,1.5rem)] leading-relaxed">{pick(l, a.answer)}</p><p className="mt-5 text-sm text-muted">{l === "ar" ? "آخر مراجعة: " : "Last reviewed: "}<time dateTime="2026-12-24">{l === "ar" ? "24 ديسمبر 2026" : "24 December 2026"}</time></p></div>
        <dl className="border-t-2 border-ink">{a.facts.map((f, i) => <div key={i} className="grid gap-x-6 border-b border-line py-3 sm:grid-cols-[8.5rem_1fr]"><dt className="font-semibold">{pick(l, f.term)}</dt><dd className="text-muted">{pick(l, f.text)}</dd></div>)}</dl>
      </div>
    </section>
  );
}
export function Qa({ l, items, title, className }: { l: string; items: { q: L; a: L }[]; title?: L; className?: string }) {
  return (
    <section className={cn("wrap grid gap-x-16 gap-y-8 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1fr_2fr]", className)}>
      <h2 className="display display-3">{pick(l, title ?? { ar: "أسئلة تتكرّر", en: "Asked often" })}</h2>
      <div className="border-t-2 border-current">{items.map((x, i) => <details key={i} className="group border-b border-current/25" open={i === 0}><summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold [&::-webkit-details-marker]:hidden"><h3>{pick(l, x.q)}</h3><span aria-hidden className="relative size-5 shrink-0"><i className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-current" /><i className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-current transition-transform duration-300 group-open:rotate-90" /></span></summary><p className="max-w-[46rem] pb-6 text-lg leading-relaxed">{pick(l, x.a)}</p></details>)}</div>
      <JsonLd data={faqLd(l, items)} />
    </section>
  );
}
/** Closing action in the colour of whoever it speaks to. */
export function Band({ tone, title, body, href, cta, aside }: { tone: "pink" | "yellow" | "carbon"; title: string; body?: string; href: string; cta: string; aside?: ReactNode }) {
  return <section className={cn(tone === "pink" ? "copy-pink" : tone === "yellow" ? "copy-yellow" : "copy-carbon on-carbon")}><div className="perf-t h-3 w-full bg-bg [transform:scaleY(-1)]" aria-hidden /><div className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-8 py-[clamp(4rem,9vw,8rem)]"><div><h2 className="display display-2 max-w-[17ch]">{title}</h2>{body && <p className="mt-4 max-w-[36rem] text-lg">{body}</p>}</div><div className="flex flex-wrap items-center gap-4">{aside}<Link href={href} data-magnetic className={cn("btn text-lg", tone === "carbon" ? "bg-white text-[#1B28A8]" : "bg-[#11153A] text-white")}>{cta}<Icon name="arrow" flip /></Link></div></div></section>;
}
export function DataTable({ caption, head, rows, className, num = [] }: { caption: string; head: string[]; rows: ReactNode[][]; className?: string; num?: number[] }) {
  return <div className={cn("overflow-x-auto", className)} tabIndex={0} role="region" aria-label={caption}><table className="tbl min-w-[38rem]"><caption className="pb-3 text-start text-sm text-muted">{caption}</caption><thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, k) => k === 0 ? <th key={k} scope="row" className="!border-b !border-line !font-semibold">{c}</th> : <td key={k} className={num.includes(k) ? "tabular-nums whitespace-nowrap" : ""}>{c}</td>)}</tr>)}</tbody></table></div>;
}
export const Note = ({ children, className }: { children: ReactNode; className?: string }) => <p className={cn("border-s-4 border-carbon ps-4 text-muted", className)}>{children}</p>;
