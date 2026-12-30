import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { Living } from "@/components/site/film";
import { Prose } from "@/components/site/prose";
import { AUDIENCES, HELP, helpBySlug } from "@/content/help";
import { Link } from "@/i18n/routing";
import { cn, pick } from "@/lib/cn";
import { Crumbs, meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => HELP.map((h) => ({ slug: h.slug }));
/** The summary, then as much of the answer as a result card shows. */
const describe = (h: NonNullable<ReturnType<typeof helpBySlug>>, l: "ar" | "en") => { let s = h.summary[l]; for (const w of h.body.flatMap((b) => ("items" in b ? b.items[l] : b.type === "h" ? [] : [b.text[l]])).join(" ").split(" ")) { if (s.length + w.length > 150) return `${s.replace(/[،,:;.]$/, "")}…`; s += ` ${w}`; } return s; };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { locale, slug } = await params, h = helpBySlug(slug); if (!h) notFound(); return meta(locale, `/help/${slug}`, { title: h.title, desc: { ar: describe(h, "ar"), en: describe(h, "en") }, og: "help" }); }
export default async function Page({ params }: P) {
  const { locale: l, slug } = await params; setRequestLocale(l); const h = helpBySlug(slug); if (!h) notFound(); const ar = l === "ar", a = AUDIENCES.find((x) => x.id === h.audience)!;
  return (
    <article><header className={cn(h.audience === "merchant" ? "copy-pink" : h.audience === "driver" ? "copy-yellow" : "bg-sunk")}><div className="wrap grid items-end gap-x-14 gap-y-8 pt-32 lg:grid-cols-[1.35fr_1fr]"><div className="pb-12"><Crumbs l={l} items={[{ href: "/help", t: { ar: "المساعدة", en: "Help" } }, { href: `/help/${slug}`, t: h.title }]} /><p className="mt-8 font-semibold">{pick(l, a.label)}</p><h1 className="display display-2 mt-1 max-w-[20ch]">{pick(l, h.title)}</h1><p className="mt-4 max-w-[44rem] text-xl">{pick(l, h.summary)}</p></div><Living name={h.audience === "merchant" ? "merchants" : h.audience === "driver" ? "drivers" : h.audience === "recipient" ? "blog-address" : "contact"} l={l} eager sizes="(min-width:1024px) 40vw, 100vw" className="aspect-[4/3] w-full self-end max-lg:-mx-[clamp(1.1rem,4vw,4rem)] max-lg:w-auto" /></div></header>
      <div className="wrap grid gap-x-20 gap-y-14 py-14 lg:grid-cols-[minmax(0,1fr)_20rem]"><div className="prose-d text-lg"><Prose body={h.body} l={l} />{h.links && <p className="flex flex-wrap gap-3 pt-3">{h.links.map((x) => <Link key={x.href} href={x.href} className="btn btn-line">{pick(l, x.label)}</Link>)}</p>}</div><aside className="lg:border-s-2 lg:border-ink lg:ps-8"><h2 className="font-display text-xl font-bold">{ar ? "قريب من سؤالك" : "Close to your question"}</h2><ul className="mt-3">{h.related.map(helpBySlug).filter((x) => !!x).map((x) => <li key={x.slug} className="border-b border-line"><Link href={`/help/${x.slug}`} className="flex min-h-12 items-center py-3 font-medium hover:text-carbon">{pick(l, x.title)}</Link></li>)}</ul><p className="mt-8 text-muted">{ar ? "لم تجد ما تريد؟" : "Still stuck?"} <Link href="/contact" className="link font-semibold text-ink">{ar ? "اسأل الفريق" : "Ask the team"}</Link></p></aside></div></article>
  );
}
