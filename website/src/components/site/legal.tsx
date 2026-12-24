import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { legalBySlug, LEGAL_DOCS } from "@/content/legal";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { Crumbs, meta } from "@/lib/seo";
import { Prose } from "./prose";
type P = { params: Promise<{ locale: string }> };
const get = (slug: string) => legalBySlug(slug) ?? notFound();
export const legalMeta = (slug: string) => async ({ params }: P): Promise<Metadata> => { const d = get(slug); return meta((await params).locale, `/${slug}`, { title: d.title, desc: d.description, og: "home" }); };
/** Quiet on purpose: contents beside the text, one column, no motion. */
export const legalPage = (slug: string) => async function LegalPage({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const d = get(slug), ar = l === "ar";
  return (
    <div className="wrap pb-28 pt-32"><Crumbs l={l} items={[{ href: `/${slug}`, t: d.title }]} /><h1 className="display display-2 mt-6">{pick(l, d.title)}</h1><p className="mt-3 text-muted">{ar ? "آخر تحديث: " : "Last updated: "}<time dateTime={d.updated}>{new Intl.DateTimeFormat(ar ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "long" }).format(new Date(`${d.updated}T12:00:00Z`))}</time></p>
      {!d.reviewed && <p role="note" className="mt-8 max-w-[56rem] border-2 border-warn px-5 py-4 font-medium"><b className="text-warn">{ar ? "مسودة بانتظار المراجعة القانونية. " : "Draft awaiting legal review. "}</b>{pick(l, d.reviewNote)}</p>}
      <div className="mt-12 grid gap-x-20 gap-y-12 lg:grid-cols-[17rem_minmax(0,1fr)]"><nav aria-label={ar ? "محتويات الصفحة" : "On this page"} className="lg:sticky lg:top-28 lg:self-start"><ol className="border-t-2 border-ink">{d.sections.map((s) => <li key={s.id} className="border-b border-line"><a href={`#${s.id}`} className="flex min-h-11 items-center py-2 hover:text-carbon">{pick(l, s.title)}</a></li>)}</ol><p className="mt-6 flex flex-col text-sm">{LEGAL_DOCS.filter((x) => x.slug !== slug).map((x) => <Link key={x.slug} href={`/${x.slug}`} className="link inline-flex min-h-9 items-center">{pick(l, x.title)}</Link>)}</p></nav>
        <div className="prose-d text-lg"><p className="text-xl font-medium leading-relaxed">{pick(l, d.summary)}</p>{d.sections.map((s) => <section key={s.id} id={s.id} className="prose-d"><h2>{pick(l, s.title)}</h2><Prose body={s.body} l={l} /></section>)}</div></div></div>
  );
};
