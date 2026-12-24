"use client";
import { useMemo, useState, useTransition, ViewTransition } from "react";
import { useLocale } from "next-intl";
import { MapView } from "../portal/map-lazy";
import { useRouter } from "@/i18n/routing";
import { cn } from "@/lib/cn";
export type CovCountry = { slug: string; ar: string; en: string; cities: { id: string; ar: string; en: string; at: [number, number] }[] };
/** Choosing a country flies the live map in, then the same map element carries over to the country page. */
export function CoverageMap({ countries, only, className }: { countries: CovCountry[]; only?: string; className?: string }) {
  const l = useLocale(), ar = l === "ar", r = useRouter(), [sel, setSel] = useState(only ?? null), [, start] = useTransition(), c = countries.find((x) => x.slug === sel), n = (x: { ar: string; en: string }) => (ar ? x.ar : x.en);
  const markers = useMemo(() => (c ? c.cities.map((x) => ({ id: x.id, at: x.at, role: "daffa" as const, label: n(x), tag: n(x) })) : countries.map((x) => ({ id: x.slug, at: x.cities[0]!.at, role: "daffa" as const, label: n(x), tag: n(x) }))), [c, countries, ar]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = (slug: string) => { if (only || sel) return; setSel(slug); setTimeout(() => start(() => r.push(`/coverage/${slug}`)), 750); };
  return (
    <div className={cn("relative", className)}>
      <ViewTransition name="coverage-map" share="morph"><div className="absolute inset-0"><MapView label={c ? (ar ? `خريطة مدن ${c.ar}` : `Map of cities in ${c.en}`) : (ar ? "خريطة الدول السبع" : "Map of the seven countries")} markers={markers} fitKey={sel ?? "all"} bottom={only ? 150 : 72} onMarker={only ? undefined : go} className="size-full" /></div></ViewTransition>
      {!only && <ul className="absolute bottom-0 start-0 z-10 flex max-w-full flex-wrap gap-px bg-ink p-px">{countries.map((x) => <li key={x.slug} className="grow"><button type="button" onClick={() => go(x.slug)} onPointerEnter={() => r.prefetch(`/coverage/${x.slug}`)} aria-pressed={sel === x.slug} className={cn("min-h-12 w-full px-4 font-semibold", sel === x.slug ? "bg-carbon text-on-carbon" : "bg-surface hover:bg-sunk")}>{n(x)}</button></li>)}</ul>}
    </div>
  );
}
