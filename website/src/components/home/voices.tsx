"use client";
import { useEffect, useState } from "react";
import { useLocale } from "next-intl";
type T = { id: string; authorName: string; authorRole: string; quoteAr: string; quoteEn: string };
/** Real, consented testimonials published by ops. Until one exists this renders nothing at all. */
export function Voices() {
  const l = useLocale(), ar = l === "ar", [list, set] = useState<T[]>([]);
  useEffect(() => { fetch("/api/v1/testimonials").then((r) => (r.ok ? r.json() : [])).then((d: T[]) => set(Array.isArray(d) ? d : [])).catch(() => undefined); }, []);
  if (!list.length) return null;
  return <section aria-labelledby="voices-h" className="section bg-pink text-on-copy"><div className="wrap"><h2 id="voices-h" className="display display-3">{ar ? "بكلماتهم" : "In their words"}</h2><ul className="mt-10 divide-y-2 divide-dashed divide-current/30">{list.map((t) => <li key={t.id} className="grid gap-4 py-8 md:grid-cols-[1fr_16rem]"><blockquote className="font-display text-[clamp(1.4rem,3vw,2.6rem)] font-bold leading-snug">{ar ? t.quoteAr : t.quoteEn}</blockquote><p className="self-end"><b className="block">{t.authorName}</b>{t.authorRole}</p></li>)}</ul></div></section>;
}
