import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Metadata } from "next";
import { MDXRemote } from "next-mdx-remote/rsc";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import remarkGfm from "remark-gfm";
import type { ComponentProps, ReactNode } from "react";
import { Qa } from "@/components/site/blocks";
import { Route } from "@/components/site/paper";
import { Living } from "@/components/site/film";
import type { ImageKey } from "@/components/ui/picture";
import { brand } from "@/config/brand";
import images from "@/content/images.json";
import { POSTS, postBySlug } from "@/content/blog";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { abs, Crumbs, JsonLd, loc, meta } from "@/lib/seo";
import { day, mins } from "../data";
type P = { params: Promise<{ locale: string; slug: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => POSTS.map((p) => ({ slug: p.slug }));
export async function generateMetadata({ params }: P): Promise<Metadata> { const { locale, slug } = await params, p = postBySlug(slug); if (!p) notFound(); return meta(locale, `/blog/${slug}`, { title: p.title, desc: p.description, og: `blog-${slug}`, type: "article", published: p.date, md: true }); }
const text = (n: ReactNode): string => (typeof n === "string" || typeof n === "number" ? String(n) : Array.isArray(n) ? n.map(text).join("") : n && typeof n === "object" && "props" in n ? text((n as { props: { children?: ReactNode } }).props.children) : "");
const slugify = (s: string) => s.replace(/[*_`]/g, "").trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const parts = {
  h2: ({ children }: ComponentProps<"h2">) => <h2 id={slugify(text(children))}>{children}</h2>,
  a: ({ href = "", children }: ComponentProps<"a">) => (href.startsWith("/") ? <Link href={href} className="link">{children}</Link> : <a href={href} className="link" {...(href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {})}>{children}</a>),
  table: ({ children }: ComponentProps<"table">) => <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="table"><table className="tbl">{children}</table></div>,
};
export default async function Page({ params }: P) {
  const { locale: l, slug } = await params; setRequestLocale(l); const p = postBySlug(slug); if (!p) notFound();
  const ar = l === "ar", src = await readFile(path.join(process.cwd(), "src/content/blog", `${slug}.${loc(l)}.mdx`), "utf8"), stops = [...src.matchAll(/^## (.+)$/gm)].map((m) => ({ id: slugify(m[1]!), t: m[1]!.replace(/[*_`]/g, "") })), img = images[p.image as ImageKey];
  return (
    <>
      <JsonLd data={{ "@type": "Article", headline: pick(l, p.title), description: pick(l, p.description), image: abs(img.src), datePublished: p.date, dateModified: p.date, inLanguage: loc(l), author: { "@id": abs("/#org") }, publisher: { "@id": abs("/#org") }, mainEntityOfPage: abs(`/${loc(l)}/blog/${slug}`) }} />
      <header className="wrap grid items-end gap-x-14 gap-y-8 pt-32 lg:grid-cols-[1.25fr_1fr]"><div><Crumbs l={l} items={[{ href: "/blog", t: { ar: "المدوّنة", en: "Blog" } }, { href: `/blog/${slug}`, t: p.tag }]} /><h1 className="mt-6 font-display text-[clamp(2rem,4.7vw,4.7rem)] font-extrabold leading-[1.36] ltr:leading-[1.02] ltr:tracking-[-.04em]">{pick(l, p.title)}</h1><p className="mt-5 text-muted">{ar ? `فريق ${brand.name.ar}، ` : `The ${brand.name.en} team, `}<time dateTime={p.date}>{day(p.date, l)}</time>{ar ? "، " : ", "}{mins(p, l)}</p></div><Living name={p.image as ImageKey} l={l} eager sizes="(min-width:1024px) 42vw, 100vw" className="aspect-[4/3] w-full shadow-[-14px_14px_0_var(--carbon)]" /></header>
      <div className="wrap grid gap-x-20 gap-y-10 py-[clamp(3rem,6vw,5rem)] lg:grid-cols-[17rem_minmax(0,1fr)]"><aside className="max-lg:hidden"><div className="sticky top-28"><Route label={ar ? "محطات المقال" : "In this article"} stops={stops} /></div></aside><div id="article"><p className="copy-carbon on-carbon max-w-[68ch] px-[clamp(1.2rem,3vw,2.2rem)] py-7 text-[clamp(1.1rem,1.5vw,1.35rem)] font-medium leading-relaxed">{pick(l, p.answer)}</p><div className="prose-d mt-10 text-[1.13rem] leading-[1.9] ltr:leading-[1.75]"><MDXRemote source={src} components={parts} options={{ mdxOptions: { remarkPlugins: [remarkGfm] } }} /></div>{p.sources.length > 0 && <section className="mt-14 max-w-[68ch] border-t-2 border-ink pt-5"><h2 className="font-display text-xl font-bold">{ar ? "المصادر" : "Sources"}</h2><ul className="mt-2">{p.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noopener" className="link inline-flex min-h-9 items-center">{pick(l, s.label)}</a></li>)}</ul></section>}</div></div>
      <Qa l={l} items={p.faq} className="border-t-2 border-dashed border-line" />
      <nav aria-label={ar ? "مقالات أخرى" : "More articles"} className="border-t-2 border-ink">{p.related.map((r) => postBySlug(r)).filter((x) => !!x).map((x) => <Link key={x.slug} href={`/blog/${x.slug}`} className="group block border-b border-line hover:bg-surface"><span className="wrap flex flex-wrap items-baseline justify-between gap-x-10 gap-y-1 py-7"><b className="font-display text-[clamp(1.25rem,2.4vw,2.1rem)] font-bold leading-snug group-hover:text-carbon">{pick(l, x.title)}</b><span className="text-muted">{mins(x, l)}</span></span></Link>)}</nav>
    </>
  );
}
