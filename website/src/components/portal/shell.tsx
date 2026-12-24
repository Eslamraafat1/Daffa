"use client";
import "./portal.css";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { motion } from "motion/react";
import { useApi, useAct, api, type Notice } from "@/lib/api";
import { auth } from "@/lib/auth-client";
import { useLive } from "@/lib/live";
import { cn, type L } from "@/lib/cn";
import { Link, usePathname, useRouter } from "@/i18n/routing";
import { Mark as Helm } from "../brand/logo";
import { Icon, type IconName } from "../ui/icons";
import { useLocaleSwitch, useThemeSwitch } from "../shell/header";
import { Ago, Btn, Code, Drawer, Empty, IconBtn, Load, Modal } from "./bits";
import { useL, useMe } from "./provider";

export type NavEntry = { href: string; label: L; /** One word for the phone's bottom bar. */ short?: L; icon: IconName; /** Shown in the phone's bottom bar. Mark at most four. */ tab?: boolean; /** Live number beside the label. */ badge?: number };
export type NavGroup = { title?: L; items: NavEntry[] };
export type ShellProps = { /** merchant = pink copy, ops = carbon copy. */ line: "merchant" | "ops"; root: string; copyName: L; name: string; nav: NavGroup[]; primary?: { href: string; label: L; short?: L; icon?: IconName; key?: string }; keys?: { k: string; label: L }[]; children: ReactNode; orderHref?: (id: string) => string };

/** The signed-in frame: counterfoil on the side, page on the other half of the perforation. */
export function Shell({ line, root, copyName, name, nav, primary, keys = [], children, orderHref }: ShellProps) {
  const { t, l } = useL(), path = usePathname(), router = useRouter(), me = useMe(), live = useLive(), theme = useThemeSwitch(), swap = useLocaleSwitch();
  const [more, setMore] = useState(false), [inbox, setInbox] = useState(false), [help, setHelp] = useState(false), main = useRef<HTMLElement>(null);
  const items = nav.flatMap((g) => g.items), on = (h: string) => (h === root ? path === root : path === h || path.startsWith(`${h}/`)), tabs = items.filter((i) => i.tab).slice(0, 4), copy = line === "merchant" ? "copy-pink" : "copy-carbon", tab = line === "merchant" ? copy : "text-carbon shadow-[inset_0_3px_0_var(--carbon)]"; // the main action is already a filled carbon tab
  const unread = useApi<{ unread: number }>("/notifications", { limit: 1 }, { refetchInterval: 120_000 }).data?.unread ?? 0;
  useEffect(() => { setMore(false); setInbox(false); }, [path]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return; const el = e.target as HTMLElement; if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return;
      if (e.key === "/" || (e.code === "Slash" && !e.shiftKey)) { const s = document.querySelector<HTMLInputElement>("[data-search]"); if (s) { e.preventDefault(); s.focus(); s.select(); } }
      else if (e.key === "?" || e.key === "؟") { e.preventDefault(); setHelp(true); }
      else if (primary?.key && e.code === `Key${primary.key.toUpperCase()}`) { e.preventDefault(); router.push(primary.href); }
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [primary, router]);
  const out = useAct(async () => { await auth.signOut(); return { ok: true as const }; }, { onDone: () => window.location.assign(`/${l}/sign-in`) });
  const liveText = { live: { ar: "مباشر", en: "Live" }, polling: { ar: "يُحدَّث كل 15 ثانية", en: "Updating every 15 s" }, connecting: { ar: "جارٍ الاتصال", en: "Connecting" } }[live];
  const LiveDot = <span role="status" className="flex items-center gap-2 text-[.9rem] text-muted"><span aria-hidden="true" className={cn("size-2", live === "live" ? "bg-ok" : live === "polling" ? "bg-warn" : "bg-line")} /><span className="lg:block">{t(liveText)}</span></span>;
  const Item = ({ i, rail }: { i: NavEntry; rail?: boolean }) => { const a = on(i.href); return <Link href={i.href} aria-current={a ? "page" : undefined} title={rail ? t(i.label) : undefined} className={cn("relative flex min-h-11 items-center gap-3 rounded-sheet px-3 font-medium", rail && "md:max-xl:justify-center md:max-xl:px-0", a ? "text-ink" : "text-muted hover:bg-sunk hover:text-ink")}>{a && <motion.span layoutId={rail ? "nav-on" : undefined} aria-hidden="true" transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }} className={cn("absolute inset-0 rounded-sheet", copy)} />}<Icon name={i.icon} className={cn("relative size-5", a && (line === "ops" ? "text-white" : "text-on-copy"))} /><span className={cn("relative", rail && "md:max-xl:sr-only", a && (line === "ops" ? "text-white" : "text-on-copy"))}>{t(i.label)}</span>{!!i.badge && <span className={cn("relative ms-auto text-[.94rem] font-semibold tabular-nums", rail && "md:max-xl:absolute md:max-xl:end-1 md:max-xl:top-0", a && (line === "ops" ? "text-white" : "text-on-copy"))}>{i.badge}</span>}</Link>; };
  const account = <><button type="button" onClick={theme} className="flex min-h-11 w-full items-center gap-3 rounded-sheet px-3 font-medium text-muted hover:bg-sunk hover:text-ink"><Icon name="sun" className="hidden size-5 dark:block" /><Icon name="moon" className="size-5 dark:hidden" />{t({ ar: "بدّل المظهر", en: "Switch theme" })}</button><button type="button" onClick={() => { void api("PATCH", "/me", { body: { locale: l === "ar" ? "en" : "ar" } }).catch(() => undefined); swap(); }} lang={l === "ar" ? "en" : "ar"} className="flex min-h-11 w-full items-center gap-3 rounded-sheet px-3 font-medium text-muted hover:bg-sunk hover:text-ink"><Icon name="globe" />{l === "ar" ? "English" : "العربية"}</button><button type="button" onClick={() => out.mutate()} className="flex min-h-11 w-full items-center gap-3 rounded-sheet px-3 font-medium text-muted hover:bg-sunk hover:text-ink"><Icon name="exit" flip />{t({ ar: "تسجيل الخروج", en: "Sign out" })}</button></>;
  const bell = <button type="button" onClick={() => setInbox(true)} aria-label={t({ ar: `الإشعارات${unread ? `، ${unread} غير مقروء` : ""}`, en: `Notifications${unread ? `, ${unread} unread` : ""}` })} className="relative grid size-11 place-items-center rounded-sheet hover:bg-black/10"><Icon name="bell" />{unread > 0 && <span className="absolute end-0.5 top-0.5 grid h-5 min-w-5 place-items-center bg-carbon px-1 text-[.8rem] font-semibold leading-none tabular-nums text-on-carbon">{unread > 99 ? "99" : unread}</span>}</button>;
  return (
    <div className="min-h-svh md:grid md:grid-cols-[76px_minmax(0,1fr)] xl:grid-cols-[248px_minmax(0,1fr)]">
      <a href="#work" className="btn btn-primary skip">{t({ ar: "انتقل إلى المحتوى", en: "Skip to content" })}</a>
      <aside className="no-print sticky top-0 z-30 hidden h-svh md:block">
        <div className="perf-e flex h-full flex-col bg-surface pe-2">
          <Link href={root} className={cn(copy, "flex min-h-[76px] flex-col justify-center px-4 md:max-xl:items-center md:max-xl:px-0")}><span className="flex items-center gap-3"><Helm className="size-8 shrink-0" /><span className="min-w-0 md:max-xl:sr-only"><span className="block truncate font-display text-[1.05rem] font-bold leading-relaxed">{name}</span><span className="print block text-[1.05rem]">{t(copyName)}</span></span></span></Link>
          {primary && <div className="px-2 pt-3"><Link href={primary.href} aria-keyshortcuts={primary.key} title={t(primary.label)} className="btn btn-primary btn-sm w-full md:max-xl:px-0"><Icon name={primary.icon ?? "plus"} /><span className="md:max-xl:sr-only">{t(primary.label)}</span></Link></div>}
          <nav aria-label={t({ ar: "الأقسام", en: "Sections" })} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-2 py-3 [scrollbar-width:thin]">{nav.map((g, i) => <div key={i} className={cn(i > 0 && "border-t border-line pt-3")}>{g.title && <div className="mb-1 px-3 text-[.86rem] text-muted md:max-xl:sr-only">{t(g.title)}</div>}{g.items.map((x) => <Item key={x.href} i={x} rail />)}</div>)}</nav>
          <div className="tear px-4 py-3 md:max-xl:px-2"><div className="truncate font-medium md:max-xl:sr-only">{me.name}</div><div className="md:max-xl:[&_span:last-child]:sr-only md:max-xl:[&>span]:justify-center">{LiveDot}</div></div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-col">
        <div className={cn("no-print sticky top-0 z-20 flex h-14 items-center gap-1 px-3 md:hidden", copy)}><Link href={root} className="me-auto flex min-w-0 items-center gap-2.5"><Helm className="size-7 shrink-0" /><span className="truncate font-display font-bold">{name}</span></Link>{bell}</div>
        <div className="no-print hidden justify-end gap-1 px-8 pt-4 md:flex">{bell}<IconBtn icon="keyboard" label={t({ ar: "اختصارات لوحة المفاتيح", en: "Keyboard shortcuts" })} onClick={() => setHelp(true)} className="size-11 max-lg:hidden" /><AccountMenu name={me.name} email={me.email}>{account}</AccountMenu></div>
        <main id="work" ref={main} tabIndex={-1} className="shell-main mx-auto w-full max-w-[1480px] flex-1 px-4 pb-28 pt-5 outline-none md:px-8 md:pb-14 md:pt-2">{children}</main>
      </div>
      <nav aria-label={t({ ar: "تنقّل سريع", en: "Quick navigation" })} className="no-print fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t-2 border-ink bg-surface pb-[env(safe-area-inset-bottom)] md:hidden">
        {tabs.slice(0, 2).map((i) => <TabLink key={i.href} i={i} on={on(i.href)} copy={tab} />)}
        {primary && <Link href={primary.href} className="flex min-h-16 flex-col items-center justify-center gap-0.5 bg-carbon text-[.82rem] font-semibold text-on-carbon"><Icon name={primary.icon ?? "plus"} className="size-6" />{t(primary.short ?? primary.label)}</Link>}
        {tabs.slice(2, primary ? 3 : 4).map((i) => <TabLink key={i.href} i={i} on={on(i.href)} copy={tab} />)}
        <button type="button" onClick={() => setMore(true)} aria-haspopup="dialog" className="flex min-h-16 flex-col items-center justify-center gap-0.5 text-[.82rem] font-medium text-muted"><Icon name="menu" className="size-6" flip />{t({ ar: "المزيد", en: "More" })}</button>
      </nav>
      <Drawer open={more} onClose={() => setMore(false)} title={name}><div className="space-y-3 p-3">{nav.map((g, i) => <div key={i} className={cn("grid grid-cols-2 gap-x-2", i > 0 && "border-t border-line pt-3")}>{g.items.map((x) => <Item key={x.href} i={x} />)}</div>)}<div className="border-t border-line pt-3">{account}<div className="px-3 pt-2">{LiveDot}</div></div></div></Drawer>
      <Inbox open={inbox} onClose={() => setInbox(false)} orderHref={orderHref} />
      <Modal open={help} onClose={() => setHelp(false)} title={t({ ar: "اختصارات لوحة المفاتيح", en: "Keyboard shortcuts" })}><dl className="space-y-1">{[{ k: "J / K", label: { ar: "الصف التالي / السابق", en: "Next / previous row" } }, { k: "Enter", label: { ar: "افتح الصف", en: "Open the row" } }, { k: "X", label: { ar: "حدّد الصف", en: "Select the row" } }, { k: "/", label: { ar: "ابحث", en: "Search" } }, ...(primary?.key ? [{ k: primary.key.toUpperCase(), label: primary.label }] : []), ...keys, { k: "?", label: { ar: "هذه القائمة", en: "This list" } }].map((x) => <div key={x.k} className="flex items-center justify-between border-b border-line py-2"><dt>{t(x.label)}</dt><dd><kbd dir="ltr" className="print border-[1.5px] border-ink px-2 text-[1.2rem]">{x.k}</kbd></dd></div>)}</dl></Modal>
    </div>
  );
}
function TabLink({ i, on, copy }: { i: NavEntry; on: boolean; copy: string }) { const { t } = useL(); return <Link href={i.href} aria-current={on ? "page" : undefined} className={cn("flex min-h-16 flex-col items-center justify-center gap-0.5 text-[.82rem] font-medium", on ? copy : "text-muted")}><Icon name={i.icon} className="size-6" />{t(i.short ?? i.label)}</Link>; }
function AccountMenu({ name, email, children }: { name: string; email: string; children: ReactNode }) {
  const { t } = useL(), [open, set] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const f = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) set(false); }; addEventListener("pointerdown", f); addEventListener("keydown", f); return () => { removeEventListener("pointerdown", f); removeEventListener("keydown", f); }; }, [open]);
  return <div ref={box} className="relative hidden md:block"><button type="button" onClick={() => set(!open)} aria-expanded={open} aria-label={t({ ar: "الحساب", en: "Account" })} className="grid size-11 place-items-center rounded-sheet hover:bg-black/10"><Icon name="user" /></button>{open && <div className="sheet absolute end-0 top-12 z-40 w-64 p-2 text-ink motion:animate-[p-in_.16s_ease-out]"><div className="border-b border-line px-3 pb-2.5 pt-1.5"><div className="truncate font-semibold">{name}</div><bdi dir="ltr" className="block truncate text-[.9rem] text-muted rtl:text-right">{email}</bdi></div>{children}</div>}</div>;
}
function Inbox({ open, onClose, orderHref }: { open: boolean; onClose: () => void; orderHref?: (id: string) => string }) {
  const { t, l } = useL(), q = useApi<{ items: Notice[]; unread: number }>(open ? "/notifications" : null, { limit: 40 }), read = useAct(() => api("POST", "/notifications/read"), { refresh: ["/notifications"] });
  return <Drawer open={open} onClose={onClose} title={t({ ar: "الإشعارات", en: "Notifications" })} foot={q.data?.unread ? <Btn icon="check" busy={read.isPending} onClick={() => read.mutate()}>{t({ ar: "علّم الكل كمقروء", en: "Mark all as read" })}</Btn> : undefined}><Load q={q}>{(d) => !d.items.length ? <Empty icon="bell" title={t({ ar: "لا إشعارات بعد", en: "No notifications yet" })} body={t({ ar: "نكتب لك هنا عند استلام الشحنة وتسليمها وعند تعذّر التسليم وعند تحويل مستحقاتك.", en: "We write here when a parcel is picked up, delivered or fails, and when a payout is sent." })} /> : <ul>{d.items.map((n) => { const code = /DF[0-9A-Z]{6,}/.exec(n.bodyEn)?.[0], body = l === "en" ? n.bodyEn : n.bodyAr, inner = <><span aria-hidden="true" className={cn("mt-2 size-2.5 shrink-0", n.readAt ? "border border-line" : "bg-carbon")} /><span className="min-w-0 flex-1"><span className="block font-semibold">{l === "en" ? n.titleEn : n.titleAr}</span><span className="block text-muted">{code ? <>{body.split(code)[0]}<Code>{code}</Code></> : body}</span><span className="text-[.88rem] text-muted"><Ago at={n.createdAt} /></span></span></>, c = "flex w-full gap-3 border-b border-line px-5 py-3.5"; return <li key={n.id}>{n.orderId && orderHref ? <Link href={orderHref(n.orderId)} onClick={onClose} className={cn(c, "hover:bg-sunk")}>{inner}</Link> : <div className={c}>{inner}</div>}</li>; })}</ul>}</Load></Drawer>;
}
