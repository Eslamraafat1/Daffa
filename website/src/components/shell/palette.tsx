"use client";
import { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { LEGAL, NAV } from "@/config/nav";
import { SERVICES_INDEX } from "@/config/services-index";
import { pick, cn } from "@/lib/cn";
import { motionOn, setMotion } from "@/lib/motion";
import { Icon, type IconName } from "../ui/icons";
import { Dialog } from "./dialog";
const norm = (s: string) => s.toLowerCase().replace(/[\u064B-\u0652]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
export function Palette({ onClose, onTheme, onLocale }: { onClose: () => void; onTheme: () => void; onLocale: () => void }) {
  const t = useTranslations(), l = useLocale(), router = useRouter(), [q, setQ] = useState(""), [i, setI] = useState(0);
  const items = useMemo(() => {
    const go = (href: string) => () => { onClose(); router.push(href); };
    const all: { id: string; label: string; hint?: string; icon: IconName; run: () => void; alt: string }[] = [
      ...NAV.map((n) => ({ id: n.href, label: pick(l, n.label), hint: pick(l, n.hint), icon: n.icon, run: go(n.href), alt: `${n.label.ar} ${n.label.en} ${n.hint.ar} ${n.hint.en}` })),
      ...SERVICES_INDEX.map((s) => ({ id: s.slug, label: pick(l, s.name), hint: pick(l, s.short), icon: "parcel" as IconName, run: go(`/services/${s.slug}`), alt: `${s.name.ar} ${s.name.en}` })),
      ...LEGAL.map((n) => ({ id: n.href, label: pick(l, n.label), icon: "doc" as IconName, run: go(n.href), alt: `${n.label.ar} ${n.label.en}` })),
      { id: "theme", label: t("nav.theme"), icon: "moon", run: () => { onClose(); setTimeout(onTheme, 50); }, alt: "theme dark light مظهر ليلي" }, { id: "lang", label: t("nav.language"), icon: "globe", run: () => { onClose(); onLocale(); }, alt: "language english arabic عربي لغة" },
      { id: "motion", label: motionOn() ? t("nav.motionOff") : t("nav.motionOn"), icon: "motion", run: () => { setMotion(!motionOn()); onClose(); }, alt: "motion animation حركة" }];
    const code = q.trim().toUpperCase().replace(/[^A-Z0-9]/g, ""), n = norm(q.trim()), hit = n ? all.filter((x) => norm(`${x.label} ${x.alt}`).includes(n)) : all;
    return /^DF[A-Z0-9]{6,}$/.test(code) ? [{ id: "track", label: `${t("palette.track")} ${code}`, icon: "pin" as IconName, run: go(`/track/${code}`), alt: "", hint: undefined }, ...hit] : hit;
  }, [q, l, t, router, onClose, onTheme, onLocale]);
  const cur = Math.min(i, items.length - 1);
  return (
    <Dialog onClose={onClose} label={t("nav.search")} className="sheet mx-auto mt-[12vh] w-[min(640px,92vw)] overflow-hidden bg-surface p-0 text-ink backdrop:bg-[#0B0E24]/60">
      <div className="flex items-center gap-3 border-b-2 border-ink px-4"><Icon name="search" />
        <input autoFocus role="combobox" aria-expanded aria-controls="pal" aria-activedescendant={items[cur] ? `pal-${cur}` : undefined} value={q} onChange={(e) => { setQ(e.target.value); setI(0); }} placeholder={t("palette.placeholder")} aria-label={t("palette.placeholder")} className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none"
          onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setI((cur + 1) % Math.max(1, items.length)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI((cur - 1 + items.length) % Math.max(1, items.length)); } else if (e.key === "Enter") items[cur]?.run(); }} /></div>
      <ul id="pal" role="listbox" aria-label={t("palette.pages")} className="max-h-[52vh] overflow-y-auto p-2">
        {items.map((x, k) => <li key={x.id} id={`pal-${k}`} role="option" aria-selected={k === cur} ref={(el) => { if (k === cur) el?.scrollIntoView({ block: "nearest" }); }} onMouseMove={() => setI(k)} onClick={x.run} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-sheet px-3", k === cur && "bg-carbon text-on-carbon")}><Icon name={x.icon} /><span className="font-medium">{x.label}</span>{x.hint && <span className={cn("ms-auto truncate text-sm", k === cur ? "" : "text-muted")}>{x.hint}</span>}</li>)}
        {!items.length && <li className="px-3 py-8 text-center text-muted">{t("palette.empty")}</li>}
      </ul>
    </Dialog>
  );
}
