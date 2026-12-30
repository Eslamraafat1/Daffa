"use client";
import type { ReactNode } from "react";
import { Link } from "@/i18n/routing";
import { cn, type L } from "@/lib/cn";
import { Logo } from "../brand/logo";
import { Living } from "../site/film";
import { useL } from "../portal";
import { useLocaleSwitch, useThemeSwitch } from "../shell/header";
import { Icon } from "../ui/icons";

const COPY = { merchant: "copy-pink", driver: "copy-yellow", daffa: "copy-carbon" } as const;
const WORLD = { merchant: "first-order", driver: "first-shift", daffa: "same-day" } as const;
/** Bars made from whatever is being typed, so the slip is visibly about this person. Decoration only: it is not a scannable code. */
function Bars({ text }: { text: string }) {
  const bars: number[] = []; for (let i = 0, h = 2166136261; i < 56; i++) { h = Math.imul(h ^ (text.charCodeAt(i % (text.length || 1)) || 68) ^ i, 16777619) >>> 0; bars.push(1 + ((h >>> 13) % 4)); }
  return <div aria-hidden="true" className="flex h-16 w-full gap-[2px] overflow-hidden lg:h-20">{bars.map((b, i) => <span key={i} className={cn("transition-[flex-grow] duration-300", i % 2 ? "bg-transparent" : "bg-current")} style={{ flex: `${b} 1 0` }} />)}</div>;
}
/** Every account screen is one waybill: the coloured leaf says whose it is and prints what you type, the white leaf is the form. */
export function AuthSheet({ line, title, lead, slip, seed = "", children, foot, wide }: { line: keyof typeof COPY; title: L; lead?: L; slip?: { k: L; v?: string; ltr?: boolean }[]; seed?: string; children: ReactNode; foot?: ReactNode; wide?: boolean }) {
  const { t, l } = useL(), theme = useThemeSwitch(), swap = useLocaleSwitch(), b = "grid h-11 min-w-11 place-items-center rounded-sheet px-2 font-medium hover:bg-sunk";
  return (
    <div className="flex min-h-svh flex-col">
      <header className="wrap flex h-[72px] items-center gap-1"><Link href="/" aria-label={t({ ar: "دفّة، الرئيسية", en: "Daffa, home" })} className="-ms-1 me-auto rounded-sheet p-1"><Logo locale={l} /></Link><button type="button" className={b} onClick={theme} aria-label={t({ ar: "بدّل بين الفاتح والداكن", en: "Switch light and dark" })}><Icon name="sun" className="hidden size-5 dark:block" /><Icon name="moon" className="size-5 dark:hidden" /></button><button type="button" className={b} onClick={swap} lang={l === "ar" ? "en" : "ar"}>{l === "ar" ? "English" : "العربية"}</button></header>
      <main id="main" className="wrap flex flex-1 items-start pb-14 pt-2 lg:items-center lg:pb-20">
        <div className={cn("mx-auto w-full lg:grid", wide ? "max-w-6xl lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]" : "max-w-5xl lg:grid-cols-2")}>
          <div className={cn("a-leaf flex flex-col justify-between gap-8 rounded-t-sheet px-6 pb-9 pt-7 lg:rounded-none lg:p-11", COPY[line])}>
            <div><h1 className="display text-[clamp(1.9rem,4.4vw,3.5rem)]">{t(title)}</h1>{lead && <p className="mt-3 max-w-[38ch] text-[1.05rem] lg:mt-5 lg:text-[1.15rem]">{t(lead)}</p>}</div>
            <Living name={WORLD[line]} l={l} sizes="(min-width:1024px) 34vw, 1px" className="-mx-11 hidden min-h-72 flex-1 lg:block" />
            {slip && <div className="hidden lg:block"><dl className="mb-6 space-y-4">{slip.map((r) => <div key={r.k.en} className="border-b border-current/30 pb-1.5"><dt className="text-[.92rem] text-muted">{t(r.k)}</dt><dd className={cn("min-h-8 truncate text-[1.5rem] leading-8", r.ltr ? "print" : "font-semibold")}>{r.ltr ? <bdi dir="ltr">{r.v}</bdi> : r.v}</dd></div>)}</dl><Bars text={seed} /></div>}
          </div>
          <div className="a-form bg-surface px-6 pb-8 pt-9 lg:p-11">{children}{foot && <div className="mt-7 border-t-2 border-dashed border-line pt-5">{foot}</div>}</div>
        </div>
      </main>
    </div>
  );
}
