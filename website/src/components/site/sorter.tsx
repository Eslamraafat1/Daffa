"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "next-intl";
import { SERVICES_INDEX, type ServiceSlug } from "@/config/services-index";
import { Link } from "@/i18n/routing";
import { cn, pick, type L } from "@/lib/cn";
import { Icon, type IconName } from "../ui/icons";
type Need = "today" | "saver" | "cash" | "daily" | "back" | "big";
const NEEDS: { k: Need; t: L; to: ServiceSlug }[] = [{ k: "today", t: { ar: "يصل اليوم", en: "Must arrive today" }, to: "same-day" }, { k: "saver", t: { ar: "أهم شيء السعر", en: "Price comes first" }, to: "next-day" }, { k: "cash", t: { ar: "العميل يدفع نقدًا", en: "Customer pays cash" }, to: "cash-on-delivery" }, { k: "daily", t: { ar: "أشحن كل يوم", en: "I ship every day" }, to: "scheduled-routes" }, { k: "back", t: { ar: "طرد يعود إليّ", en: "Something's coming back" }, to: "returns" }, { k: "big", t: { ar: "إلى مدينة أخرى", en: "Going to another city" }, to: "intercity-freight" }];
const ICON: Record<ServiceSlug, IconName> = { "same-day": "sun", "next-day": "clock", "cash-on-delivery": "cash", "scheduled-routes": "route", returns: "returns", "intercity-freight": "van" }, TONE = ["bg-[#2536D9] text-white", "bg-white text-[#11153A]", "bg-[#FFABC4] text-[#11153A]", "bg-[#FFD43B] text-[#11153A]", "bg-white text-[#11153A]", "bg-[#2536D9] text-white"];
/** A sorting belt: parcels circulate until a need is picked, then the diverter sends the right one down the chute. */
export function Sorter() {
  const l = useLocale(), ar = l === "ar", [need, setNeed] = useState<Need | null>(null), hit = NEEDS.find((n) => n.k === need), i = SERVICES_INDEX.findIndex((s) => s.slug === hit?.to), s = SERVICES_INDEX[i], dir = ar ? 1 : -1;
  const parcel = (k: number, small?: boolean) => <span className={cn("grid place-items-center rounded-[3px]", TONE[k], small ? "size-[clamp(4.5rem,9vw,8rem)]" : "size-[clamp(6.5rem,12vw,10.5rem)]")}><Icon name={ICON[SERVICES_INDEX[k]!.slug]} className="size-[46%]" /></span>;
  return (
    <div>
      <fieldset className="wrap"><legend className="text-lg font-semibold">{ar ? "ما أهم شيء في شحنتك؟" : "What matters most about your parcel?"}</legend><div className="mt-4 flex flex-wrap gap-2.5">{NEEDS.map((n) => <button key={n.k} type="button" aria-pressed={need === n.k} onClick={() => setNeed(need === n.k ? null : n.k)} className={cn("min-h-12 border-2 border-ink px-5 font-semibold transition-colors", need === n.k ? "bg-ink text-bg" : "hover:bg-ink/10")}>{pick(l, n.t)}</button>)}</div></fieldset>
      <div className="relative mt-12 overflow-clip" aria-hidden>
        <div className="flex h-[clamp(5.4rem,10.4vw,9.2rem)] items-end"><div className={cn("flex w-max shrink-0 gap-[6vw] pe-[6vw] transition-opacity duration-500 motion:animate-[belt_26s_linear_infinite]", need && "opacity-35 [animation-play-state:paused]")} style={{ "--to": `${dir * 50}%` } as React.CSSProperties}>{[...SERVICES_INDEX, ...SERVICES_INDEX, ...SERVICES_INDEX, ...SERVICES_INDEX].map((_, k) => <span key={k}>{parcel(k % 6, true)}</span>)}</div></div>
        <div className="h-9 bg-[#11153A] bg-[radial-gradient(circle_at_50%_50%,#4354F0_0_7px,#0000_8px)] bg-[length:42px_36px]" />
      </div>
      <div className="relative min-h-[19rem] bg-sunk md:min-h-[17rem]" aria-live="polite"><div className="wrap py-10"><AnimatePresence mode="wait" initial={false}>{s ? (
        <motion.div key={s.slug} initial={{ y: -170, opacity: 0, rotate: dir * 9 }} animate={{ y: 0, opacity: 1, rotate: 0 }} exit={{ y: 90, opacity: 0 }} transition={{ type: "spring", stiffness: 210, damping: 21 }} className="flex flex-wrap items-center gap-x-10 gap-y-5">{parcel(i)}<div className="flex-1 basis-72"><p className="font-display text-[clamp(1.9rem,4.4vw,4rem)] font-extrabold leading-tight">{pick(l, s.name)}</p><p className="mt-1 text-lg text-muted">{pick(l, s.short)}</p></div><Link href={`/services/${s.slug}`} className="btn btn-primary">{ar ? "التفاصيل والحدود" : "Details and limits"}<Icon name="arrow" flip /></Link></motion.div>
      ) : <motion.p key="none" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="display display-3 max-w-[22ch] py-8 text-muted">{ar ? "اختر ما يناسبك، والسير يفرز الباقي." : "Pick one, and the belt sorts out the rest."}</motion.p>}</AnimatePresence></div></div>
    </div>
  );
}
