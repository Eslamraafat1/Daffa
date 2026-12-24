import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Band, Qa } from "@/components/site/blocks";
import { Diagram } from "@/components/site/diagrams";
import { Picture, type ImageKey } from "@/components/ui/picture";
import { Icon } from "@/components/ui/icons";
import { SERVICES_INDEX } from "@/config/services-index";
import { SERVICE_DETAILS } from "@/content/services";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { Crumbs, JsonLd, meta, serviceLd } from "@/lib/seo";
type P = { params: Promise<{ locale: string; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => SERVICES_INDEX.map((s) => ({ slug: s.slug }));
const get = (slug: string) => { const s = SERVICE_DETAILS.find((x) => x.slug === slug), n = SERVICES_INDEX.find((x) => x.slug === slug); if (!s || !n) notFound(); return { s, n }; };
const cut = (t: string) => (t.length <= 158 ? t : `${t.slice(0, t.lastIndexOf(" ", 155))}…`);
export async function generateMetadata({ params }: P): Promise<Metadata> { const { locale, slug } = await params, { s, n } = get(slug); return meta(locale, `/services/${slug}`, { title: { ar: `${n.name.ar}: كيف تعمل الخدمة وما حدودها`, en: `${n.name.en}: how it works and its limits` }, desc: { ar: cut(s.answer.ar), en: cut(s.answer.en) }, og: `service-${slug}`, md: true }); }
export default async function Page({ params }: P) {
  const { locale: l, slug } = await params; setRequestLocale(l); const ar = l === "ar", { s, n } = get(slug), i = SERVICES_INDEX.findIndex((x) => x.slug === slug), next = SERVICES_INDEX[(i + 1) % SERVICES_INDEX.length]!;
  return (
    <>
      <JsonLd data={serviceLd(l, pick(l, n.name), pick(l, s.answer), `/services/${slug}`)} />
      <header className="pt-32"><div className="wrap"><Crumbs l={l} items={[{ href: "/services", t: { ar: "الخدمات", en: "Services" } }, { href: `/services/${slug}`, t: n.name }]} /><h1 className="display display-1 mt-6 max-w-[14ch]">{pick(l, n.name)}</h1><p className="lead mt-3">{pick(l, n.short)}</p></div><figure className="mt-10 overflow-x-auto border-y-2 border-ink bg-surface py-8" tabIndex={0} aria-label={ar ? "رسم الخدمة" : "How this trip is shaped"}><div className="mx-auto max-w-[1240px] px-4"><Diagram slug={s.slug} l={l} /></div></figure></header>
      <section className="wrap grid gap-x-16 gap-y-10 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1.3fr_1fr]"><div><h2 className="display display-3">{pick(l, s.question)}</h2><p className="mt-5 text-[clamp(1.15rem,1.65vw,1.5rem)] leading-relaxed">{pick(l, s.answer)}</p></div><div><h2 className="font-display text-xl font-bold">{ar ? "لمن تناسب؟" : "Who is it for?"}</h2><ul className="mt-3 border-t-2 border-ink text-lg">{pick(l, s.suits).map((x) => <li key={x} className="flex gap-3 border-b border-line py-3"><Icon name="check" className="mt-1 size-5 text-carbon" />{x}</li>)}</ul></div></section>
      <section className="grid bg-[#11153A] text-[#EEF0FF] lg:grid-cols-[1fr_1.1fr]"><div className="relative min-h-[20rem]"><Picture name={s.image as ImageKey} l={l} sizes="(min-width:1024px) 48vw, 100vw" className="absolute inset-0 size-full object-cover" /></div><div className="px-[clamp(1.1rem,5vw,5rem)] py-[clamp(3rem,7vw,6rem)]"><h2 className="display display-3">{ar ? "كيف تسير؟" : "How does it run?"}</h2><ol className="relative mt-8 ms-2 border-s-4 border-[#4354F0] ps-8">{s.steps.map((x, k) => <li key={k} className="relative pb-8 last:pb-0"><i aria-hidden className="absolute -start-[2.72rem] top-1.5 size-5 rounded-full border-4 border-[#4354F0] bg-[#FFD43B]" /><h3 className="font-display text-xl font-bold">{pick(l, x.t)}</h3><p className="mt-1 text-lg text-[#D4D8F5]">{pick(l, x.b)}</p></li>)}</ol></div></section>
      <section className="wrap grid gap-x-16 gap-y-12 py-[clamp(4rem,8vw,7rem)] lg:grid-cols-[1.4fr_1fr]"><div><h2 className="display display-3">{ar ? "الحدود بوضوح" : "The limits, plainly"}</h2><dl className="mt-6 border-t-2 border-ink">{s.limits.map((x, k) => <div key={k} className="grid gap-x-8 border-b border-line py-4 text-lg sm:grid-cols-[11rem_1fr]"><dt className="font-semibold">{pick(l, x.k)}</dt><dd className="text-muted">{pick(l, x.v)}</dd></div>)}</dl></div><div className="self-start border-2 border-dashed border-ink p-7"><h2 className="font-display text-xl font-bold">{ar ? "ما لا تشمله" : "What it doesn't cover"}</h2><ul className="mt-4 space-y-3 text-lg">{pick(l, s.notCovered).map((x) => <li key={x} className="flex gap-3"><Icon name="close" className="mt-1.5 size-4 text-bad" />{x}</li>)}</ul><p className="mt-5"><Link href="/shipping-policy" className="link font-semibold">{ar ? "سياسة الشحن كاملة" : "Full shipping policy"}</Link></p></div></section>
      <Qa l={l} items={s.faq} className="border-t-2 border-dashed border-line" />
      <nav aria-label={ar ? "الخدمة التالية" : "Next service"} className="border-t-2 border-ink"><Link href={`/services/${next.slug}`} className="group wrap flex items-center justify-between gap-6 py-10"><span><span className="text-muted">{ar ? "التالية" : "Next"}</span><span className="display display-2 block group-hover:text-carbon">{pick(l, next.name)}</span></span><Icon name="arrow" flip className="size-12 transition-transform group-hover:translate-x-2 rtl:group-hover:-translate-x-2" /></Link></nav>
      <Band tone="carbon" title={ar ? "اعرف سعرها قبل أن تقرّر" : "Know the price before you decide"} href="/pricing" cta={ar ? "احسب السعر" : "Get a price"} />
    </>
  );
}
