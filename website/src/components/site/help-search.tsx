"use client";
import { useDeferredValue, useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { Icon } from "../ui/icons";
export type HelpRow = { slug: string; audience: string; title: string; summary: string; keys: string };
/** Arabic is typed many ways: drop marks and unify alef, yeh, teh marbuta and digits before matching. */
const norm = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[\u064B-\u065F\u0670\u0300-\u036f\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 1632));
export function HelpSearch({ rows, groups }: { rows: HelpRow[]; groups: { id: string; label: string; hint: string }[] }) {
  const ar = useLocale() === "ar", [q, setQ] = useState(""), [g, setG] = useState<string | null>(null), dq = useDeferredValue(q), idx = useMemo(() => rows.map((r) => ({ r, t: norm(r.title), s: norm(`${r.summary} ${r.keys}`) })), [rows]);
  const hits = useMemo(() => { const w = norm(dq).split(/\s+/).map((x) => (x.length > 4 ? x.replace(/^(ال|وال|بال)/, "") : x)).filter(Boolean); return idx.filter((x) => !g || x.r.audience === g).map((x) => ({ r: x.r, n: w.length ? w.reduce((a, y) => (a < 0 ? a : x.t.includes(y) ? a + 3 : x.s.includes(y) ? a + 1 : -1), 0) : 1 })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n).map((x) => x.r); }, [idx, dq, g]);
  const tone = (a: string) => (a === "merchant" ? "bg-pink" : a === "driver" ? "bg-yellow" : a === "recipient" ? "bg-ink" : "bg-carbon");
  return (
    <>
      <div className="copy-carbon on-carbon"><div className="wrap pb-12 pt-32"><h1 className="display display-1">{ar ? "بمَ نساعدك؟" : "What do you need?"}</h1><label className="relative mt-8 block"><span className="sr-only">{ar ? "ابحث في المساعدة" : "Search help"}</span><Icon name="search" className="pointer-events-none absolute start-1 top-1/2 size-8 -translate-y-1/2" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={ar ? "اكتب: عنوان خطأ، تحويل، رمز…" : "Try: wrong address, payout, code…"} className="h-20 w-full border-b-4 border-white bg-transparent ps-14 font-display text-[clamp(1.3rem,3.2vw,2.6rem)] font-bold text-white outline-none placeholder:text-white/75 focus-visible:bg-white/10" /></label><p aria-live="polite" className="mt-3 text-[#D9DDFF]">{ar ? (hits.length === 1 ? "إجابة واحدة" : hits.length === 2 ? "إجابتان" : `${hits.length} ${hits.length && hits.length < 11 ? "إجابات" : "إجابة"}`) : `${hits.length} ${hits.length === 1 ? "answer" : "answers"}`}</p></div></div>
      <div className="wrap grid gap-x-14 gap-y-8 py-12 lg:grid-cols-[17rem_1fr]">
        <div role="group" aria-label={ar ? "اختر من أنت" : "Who are you?"} className="flex gap-2 overflow-x-auto pb-2 lg:sticky lg:top-28 lg:flex-col lg:self-start">{groups.map((x) => <button key={x.id} type="button" aria-pressed={g === x.id} onClick={() => setG(g === x.id ? null : x.id)} className={cn("flex shrink-0 items-stretch text-start", g === x.id ? "bg-surface" : "hover:bg-surface")}><i aria-hidden className={cn("w-2 shrink-0 transition-[width] duration-300", tone(x.id), g === x.id && "w-5")} /><span className="px-4 py-3"><b className="block text-lg">{x.label}</b><span className="text-sm text-muted max-lg:hidden">{x.hint}</span></span></button>)}</div>
        <LayoutGroup><ul className="grid content-start gap-5 md:grid-cols-2 xl:grid-cols-3"><AnimatePresence initial={false} mode="popLayout">{hits.map((r) => <motion.li key={r.slug} layout="position" initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.94 }} transition={{ type: "spring", stiffness: 420, damping: 38 }} ><Link href={`/help/${r.slug}`} className="group relative block h-full pt-4 transition-transform duration-300 hover:-translate-y-2 hover:-rotate-1"><i aria-hidden className={cn("absolute start-0 top-0 h-5 w-24 rounded-t-[5px] transition-[width] duration-300 group-hover:w-40", tone(r.audience))} /><span className="relative block h-full bg-surface p-6 shadow-[0_14px_30px_-22px_rgb(var(--shadow)/.6)]"><b className="font-display text-xl font-bold leading-snug group-hover:text-carbon">{r.title}</b><span className="mt-1 block text-muted">{r.summary}</span></span></Link></motion.li>)}</AnimatePresence></ul>
          {!hits.length && <div className="border-2 border-dashed border-line p-8"><h2 className="font-display text-2xl font-bold">{ar ? "لا توجد إجابة بهذه الكلمات" : "Nothing matches that"}</h2><p className="mt-2 text-muted">{ar ? "جرّب كلمة أقصر، أو اسألنا مباشرة وسنرد عليك." : "Try a shorter word, or ask us directly."}</p><Link href="/contact" className="btn btn-primary mt-5">{ar ? "اسأل الفريق" : "Ask the team"}</Link></div>}</LayoutGroup>
      </div>
    </>
  );
}
