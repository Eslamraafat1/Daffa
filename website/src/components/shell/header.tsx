"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { flushSync } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { useTheme } from "next-themes";
import dynamic from "next/dynamic";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { NAV } from "@/config/nav";
import { cn, pick } from "@/lib/cn";
import { motionOn } from "@/lib/motion";
import { Logo } from "../brand/logo";
import { Icon } from "../ui/icons";
const Menu = dynamic(() => import("./menu").then((m) => m.Menu), { ssr: false });
const Palette = dynamic(() => import("./palette").then((m) => m.Palette), { ssr: false });

export function useThemeSwitch() {
  const { resolvedTheme, setTheme } = useTheme();
  return () => {
    const next = resolvedTheme === "dark" ? "light" : "dark", d = document as Document & { startViewTransition?: (f: () => void) => { finished: Promise<void> } };
    if (!d.startViewTransition || !motionOn()) return setTheme(next);
    d.documentElement.classList.add("theming");
    d.startViewTransition(() => flushSync(() => setTheme(next))).finished.finally(() => d.documentElement.classList.remove("theming"));
  };
}
export function useLocaleSwitch() {
  const l = useLocale(), path = usePathname(), router = useRouter();
  return () => { const q = window.location.search; document.cookie = `NEXT_LOCALE=${l === "ar" ? "en" : "ar"};path=/;max-age=31536000;samesite=lax`; router.replace(`${path}${q}`, { locale: l === "ar" ? "en" : "ar" }); };
}
export function Header() {
  const t = useTranslations("nav"), l = useLocale(), path = usePathname(), [menu, setMenu] = useState(false), [pal, setPal] = useState(false), [solid, setSolid] = useState(false);
  const theme = useThemeSwitch(), swap = useLocaleSwitch(), menuBtn = useRef<HTMLButtonElement>(null);
  useEffect(() => { const f = () => setSolid(window.scrollY > 24); f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.code === "KeyK") { e.preventDefault(); setPal((v) => !v); } }; addEventListener("keydown", k); return () => removeEventListener("keydown", k); }, []);
  const btn = "grid size-11 place-items-center rounded-sheet hover:bg-sunk";
  return (
    <header className={cn("fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow] duration-300", solid && "bg-bg/92 shadow-[0_1px_0_var(--line)]")}>
      <div className="wrap flex h-[72px] items-center gap-2" style={path === "/help" && !solid ? ({ color: "#fff", "--ink": "#fff", "--carbon": "#fff", "--on-carbon": "#1B28A8", "--sunk": "#ffffff2e" } as CSSProperties) : undefined}>
        <Link href="/" aria-label={l === "ar" ? "دفّة، الرئيسية" : "Daffa, home"} className="-ms-1 rounded-sheet p-1"><Logo locale={l} /></Link>
        <nav aria-label={t("menu")} className="ms-6 hidden items-center gap-1 lg:flex">
          {NAV.filter((n) => ["/merchants", "/drivers", "/services", "/pricing", "/how-it-works"].includes(n.href)).map((n) => <Link key={n.href} href={n.href} aria-current={path.startsWith(n.href) ? "page" : undefined} className="relative rounded-sheet px-3 py-2 text-[.975rem] font-medium after:absolute after:inset-x-3 after:bottom-1 after:h-[3px] after:origin-[right] after:scale-x-0 after:bg-carbon after:transition-transform hover:after:scale-x-100 aria-[current]:after:scale-x-100 ltr:after:origin-left">{pick(l, n.label)}</Link>)}
        </nav>
        <div className="ms-auto flex items-center gap-0.5">
          <button type="button" onClick={() => setPal(true)} aria-label={t("search")} aria-keyshortcuts="Control+K Meta+K" className={btn}><Icon name="search" /></button>
          <button type="button" data-theme-switch onClick={theme} aria-label={t("theme")} className={cn(btn, "hidden sm:grid")}><Icon name="sun" className="hidden size-5 dark:block" /><Icon name="moon" className="size-5 dark:hidden" /></button>
          <button type="button" data-lang-switch onClick={swap} lang={l === "ar" ? "en" : "ar"} className="hidden h-11 items-center rounded-sheet px-3 font-medium hover:bg-sunk sm:flex">{t("language")}</button>
          <Link href="/sign-in" className="hidden h-11 items-center rounded-sheet px-3 font-medium hover:bg-sunk xl:flex">{t("signIn")}</Link>
          <Link href="/sign-up" className="btn btn-primary btn-sm ms-2 hidden md:inline-flex" data-magnetic>{t("ship")}</Link>
          <button ref={menuBtn} type="button" onClick={() => setMenu(true)} aria-label={t("menu")} aria-expanded={menu} aria-haspopup="dialog" className={cn(btn, "ms-1")}><Icon name="menu" className="size-6" flip /></button>
        </div>
      </div>
      {menu && <Menu onClose={() => { setMenu(false); menuBtn.current?.focus(); }} onTheme={theme} onLocale={swap} />}
      {pal && <Palette onClose={() => setPal(false)} onTheme={theme} onLocale={swap} />}
    </header>
  );
}
