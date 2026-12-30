import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { legalBySlug, LEGAL_DOCS } from "@/content/legal";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { Crumbs, meta } from "@/lib/seo";
import { Bars } from "../ui/barcode";
import { Route } from "./paper";
import { Prose } from "./prose";
type P = { params: Promise<{ locale: string }> };
const get = (slug: string) => legalBySlug(slug) ?? notFound();
export const legalMeta = (slug: string) => async ({ params }: P): Promise<Metadata> => { const d = get(slug); return meta((await params).locale, `/${slug}`, { title: d.title, desc: d.description, og: "home" }); };
/** Calm to read: one column, and a route beside it that shows how far you have come. */
export const legalPage = (slug: string) => async function LegalPage({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const d = get(slug), ar = l === "ar";
  return (
    <><header className="copy-carbon on-carbon"><div className="wrap pb-10 pt-32"><Crumbs l={l} items={[{ href: `/${slug}`, t: d.title }]} /><h1 className="display display-1 mt-6">{pick(l, d.title)}</h1><div className="mt-8 grid items-center gap-x-10 gap-y-4 border-t-2 border-dashed border-current/50 pt-5 md:grid-cols-[auto_1fr]"><p className="text-lg">{ar ? "آخر تحديث: " : "Last updated: "}<time dateTime={d.updated}>{new Intl.DateTimeFormat(ar ? "ar-EG-u-nu-latn" : "en-GB", { dateStyle: "long" }).format(new Date(`${d.updated}T12:00:00Z`))}</time></p><Bars seed={slug} className="h-10 w-full" /></div></div></header><div className="wrap pb-28 pt-12">
      {!d.reviewed && <p role="note" className="max-w-[56rem] border-2 border-warn px-5 py-4 font-medium"><b className="text-warn">{ar ? "مسودة بانتظار المراجعة القانونية. " : "Draft awaiting legal review. "}</b>{pick(l, d.reviewNote)}</p>}
      <div className="mt-12 grid gap-x-20 gap-y-12 lg:grid-cols-[17rem_minmax(0,1fr)]"><div className="lg:sticky lg:top-28 lg:self-start"><Route label={ar ? "محتويات الصفحة" : "On this page"} stops={d.sections.map((s) => ({ id: s.id, t: pick(l, s.title) }))} /><p className="mt-6 flex flex-col text-sm">{LEGAL_DOCS.filter((x) => x.slug !== slug).map((x) => <Link key={x.slug} href={`/${x.slug}`} className="link inline-flex min-h-9 items-center">{pick(l, x.title)}</Link>)}</p></div>
        <div id="article" className="prose-d text-lg"><p className="text-xl font-medium leading-relaxed">{pick(l, d.summary)}</p>{d.sections.map((s) => <section key={s.id} id={s.id} className="prose-d"><h2>{pick(l, s.title)}</h2><Prose body={s.body} l={l} /></section>)}</div></div></div></>
  );
};
