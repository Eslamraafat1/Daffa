import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Band, Note, Qa } from "@/components/site/blocks";
import { CoverageMap } from "@/components/site/coverage-map";
import { Picture, type ImageKey } from "@/components/ui/picture";
import { COUNTRY_CONTENT, countryBySlug, PRICE_NOTE } from "@/content/countries";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { Crumbs, JsonLd, meta, serviceLd } from "@/lib/seo";
import { COV } from "../data";
type P = { params: Promise<{ locale: string; country: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => COUNTRY_CONTENT.map((c) => ({ country: c.slug }));
const get = (slug: string) => { const c = countryBySlug(slug), v = COV.find((x) => x.slug === slug); if (!c || !v) notFound(); return { c, v }; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { locale, country } = await params, { c, v } = get(country), cut = (t: string) => (t.length <= 158 ? t : `${t.slice(0, t.lastIndexOf(" ", 155))}…`); return meta(locale, `/coverage/${country}`, { title: { ar: `الشحن في ${v.ar}: المدن والأسعار والتحصيل`, en: `Shipping in ${v.en}: cities, prices and cash` }, desc: { ar: cut(c.answer.ar), en: cut(c.answer.en) }, og: `country-${country}`, md: true }); }
export default async function Page({ params }: P) {
  const { locale: l, country } = await params; setRequestLocale(l); const ar = l === "ar", { c, v } = get(country), name = ar ? v.ar : v.en;
  return (
    <>
      <JsonLd data={serviceLd(l, ar ? `الشحن في ${v.ar}` : `Shipping in ${v.en}`, pick(l, c.answer), `/coverage/${country}`, [c.code])} />
      <header className="relative pt-[72px]"><CoverageMap countries={COV} only={country} className="h-[58svh] min-h-[380px]" /><div className="wrap relative z-10"><div className="-mt-24 w-fit max-w-full bg-bg pe-10 pt-6"><Crumbs l={l} items={[{ href: "/coverage", t: { ar: "التغطية", en: "Coverage" } }, { href: `/coverage/${country}`, t: { ar: v.ar, en: v.en } }]} /><h1 className="display display-1 mt-3">{name}</h1></div></div></header>
      <section className="wrap grid gap-x-16 gap-y-8 py-[clamp(3rem,6vw,5rem)] lg:grid-cols-[1.3fr_1fr]"><div><h2 className="display display-3">{pick(l, c.question)}</h2><p className="mt-5 text-[clamp(1.15rem,1.65vw,1.5rem)] leading-relaxed">{pick(l, c.answer)}</p></div><p className="self-end border-s-4 border-yellow ps-6 text-lg leading-relaxed text-muted">{pick(l, c.intro)}</p></section>
      <section className="grid border-y-2 border-ink lg:grid-cols-2"><Picture name={c.image as ImageKey} l={l} sizes="(min-width:1024px) 50vw, 100vw" className="size-full min-h-[20rem] object-cover" /><div className="flex flex-col justify-center gap-7 bg-surface px-[clamp(1.1rem,5vw,5rem)] py-14"><div><h2 className="font-display text-2xl font-bold">{ar ? "بكم الشحن؟" : "What does it cost?"}</h2><p className="mt-2 text-lg leading-relaxed">{pick(l, c.money)}</p></div><div><h2 className="font-display text-2xl font-bold">{ar ? "والضريبة؟" : "And tax?"}</h2><p className="mt-2 text-lg leading-relaxed">{pick(l, c.tax)}</p></div><p className="text-sm text-muted">{pick(l, PRICE_NOTE)}</p></div></section>
      <section className="copy-yellow"><div className="wrap grid gap-x-16 gap-y-8 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1.2fr_1fr]"><div><h2 className="display display-3">{pick(l, c.address.title)}</h2><p className="mt-4 text-lg leading-relaxed">{pick(l, c.address.body)}</p></div><figure className="self-center bg-white p-7 text-[#11153A]"><figcaption className="border-b-2 border-dashed border-current/40 pb-2 text-sm font-semibold">{ar ? "مثال لعنوان يصل إليه السائق" : "An address a driver can find"}</figcaption><p className="pt-4 font-display text-[clamp(1.25rem,2.2vw,1.8rem)] font-bold leading-relaxed">{pick(l, c.address.example)}</p></figure></div></section>
      <section className="wrap py-[clamp(4rem,8vw,7rem)]"><h2 className="display display-3">{ar ? `ما يستحق أن تعرفه عن ${v.ar}` : `Worth knowing about ${v.en}`}</h2><div className="mt-10 gap-x-14 md:columns-2">{c.habits.map((h, i) => <div key={i} className="mb-10 break-inside-avoid border-t-2 border-ink pt-4"><h3 className="font-display text-xl font-bold">{pick(l, h.t)}</h3><p className="mt-2 text-lg leading-relaxed text-muted">{pick(l, h.b)}</p></div>)}</div></section>
      <section className="bg-sunk"><div className="wrap grid gap-x-16 gap-y-8 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1fr_2fr]"><h2 className="display display-3">{ar ? "كلمات ستسمعها" : "Words you'll hear"}</h2><dl>{c.terms.map((t, i) => <div key={i} className="grid gap-x-8 border-t border-ink/25 py-5 sm:grid-cols-[14rem_1fr]"><dt className="font-display text-xl font-bold">{pick(l, t.term)}</dt><dd className="text-lg text-muted">{pick(l, t.meaning)}</dd></div>)}</dl></div></section>
      <Qa l={l} items={c.faq} />
      <div className="wrap pb-20"><Note>{ar ? "المصادر: " : "Sources: "}{c.sources.map((s, i) => <span key={s.url}>{i > 0 && (ar ? "، " : ", ")}<a href={s.url} rel="noopener" target="_blank" className="link">{pick(l, s.label)}</a></span>)}</Note><p className="mt-6">{COV.filter((x) => x.slug !== country).map((x, i) => <span key={x.slug}>{i > 0 && <span aria-hidden className="mx-3 text-muted">/</span>}<Link href={`/coverage/${x.slug}`} className="link inline-flex min-h-9 items-center font-semibold">{ar ? x.ar : x.en}</Link></span>)}</p></div>
      <Band tone="carbon" title={ar ? `أول شحنة في ${v.ar}` : `Your first parcel in ${v.en}`} href="/pricing" cta={ar ? "احسب السعر" : "Get a price"} />
    </>
  );
}
