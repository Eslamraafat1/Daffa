"use client";
import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/routing";
import { LEGAL, NAV } from "@/config/nav";
import { cn, pick, type L } from "@/lib/cn";
import { Icon } from "../ui/icons";
import { Logo } from "../brand/logo";
import { Dialog } from "./dialog";
const LINES: { id: "merchant" | "driver" | "daffa"; name: L; cls: string }[] = [{ id: "merchant", name: { ar: "خط التاجر", en: "Merchant line" }, cls: "bg-pink" }, { id: "driver", name: { ar: "خط السائق", en: "Driver line" }, cls: "bg-yellow" }, { id: "daffa", name: { ar: "خط دفّة", en: "Daffa line" }, cls: "bg-[#8E9BFF]" }];
/** Full-screen menu drawn as a transit map: three lines, every page a station. */
export function Menu({ onClose, onTheme, onLocale }: { onClose: () => void; onTheme: () => void; onLocale: () => void }) {
  const t = useTranslations("nav"), l = useLocale(), path = usePathname(); let i = 0;
  return (
    <Dialog onClose={onClose} label={t("menu")} className="copy-carbon on-carbon m-0 h-dvh max-h-none w-screen max-w-none overflow-y-auto motion:animate-[menu-in_.55s_cubic-bezier(.7,0,.2,1)_both]">
      <style>{`@keyframes menu-in{from{clip-path:inset(0 0 100% 0)}to{clip-path:inset(0)}}@keyframes line-in{from{transform:scaleY(0)}}@keyframes stop-in{from{opacity:0;transform:translateY(14px)}}`}</style>
      <div className="wrap flex h-[72px] items-center justify-between"><Logo locale={l} className="[&_*]:text-white" /><button type="button" onClick={onClose} aria-label={t("close")} className="grid size-11 place-items-center rounded-sheet hover:bg-white/15"><Icon name="close" className="size-6" /></button></div>
      <nav className="wrap grid gap-x-10 gap-y-10 py-8 md:grid-cols-[1fr_.7fr_1.2fr] md:py-14">
        {LINES.map((line) => (
          <div key={line.id}>
            <p className="mb-5 flex items-center gap-3 text-sm font-semibold"><span className={cn("h-2 w-8", line.cls)} />{pick(l, line.name)}</p>
            <ul className={cn("relative ps-9", line.id === "daffa" && "sm:columns-2 md:columns-1 xl:columns-2")}>
              <span aria-hidden className={cn("absolute inset-y-3 start-[7px] w-2 origin-top motion:animate-[line-in_.7s_.2s_ease-out_both]", line.cls)} />
              {NAV.filter((n) => n.line === line.id).map((n) => (
                <li key={n.href} className="relative break-inside-avoid pb-5 motion:animate-[stop-in_.45s_ease-out_both]" style={{ animationDelay: `${0.15 + i++ * 0.035}s` }}>
                  <span aria-hidden className={cn("absolute -start-9 top-3 size-[22px] rounded-full border-[5px] border-[#2536D9]", path.startsWith(n.href) ? "bg-white" : line.cls)} />
                  <Link href={n.href} onClick={onClose} aria-current={path.startsWith(n.href) ? "page" : undefined} className="group block rounded-sheet"><span className="font-display text-[clamp(1.6rem,3vw,2.5rem)] font-bold leading-snug decoration-4 underline-offset-8 group-hover:underline">{pick(l, n.label)}</span><span className="block text-[#D9DDFF]">{pick(l, n.hint)}</span></Link>
                </li>))}
            </ul>
          </div>))}
      </nav>
      <div className="wrap flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-white/25 py-6">
        <Link href="/sign-in" onClick={onClose} className="btn btn-sm bg-white text-[#1B28A8]">{t("signIn")}</Link>
        <button type="button" onClick={onLocale} className="min-h-11 underline underline-offset-4">{t("language")}</button><button type="button" onClick={onTheme} className="min-h-11 underline underline-offset-4">{t("theme")}</button>
        <span className="ms-auto flex flex-wrap gap-x-5 text-sm">{LEGAL.map((x) => <Link key={x.href} href={x.href} onClick={onClose} className="py-3 hover:underline">{pick(l, x.label)}</Link>)}</span>
      </div>
    </Dialog>
  );
}
