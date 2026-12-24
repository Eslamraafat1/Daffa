import type { Metadata } from "next";
import { brand, isSet } from "@/config/brand";
import { Link } from "@/i18n/routing";
import type { L } from "./cn";
type Loc = "ar" | "en";
export const loc = (l: string): Loc => (l === "en" ? "en" : "ar");
export const abs = (p: string) => new URL(p, brand.url).toString();
/** One place for canonical, hreflang and share cards, so no page can forget one. `og` is a file in /public/og. */
export function meta(l: string, path: string, m: { title: L; desc: L; og?: string; index?: boolean; type?: "website" | "article"; published?: string; md?: boolean }): Metadata {
  const k = loc(l), url = `/${k}${path}`, image = { url: `/og/${m.og ?? "home"}-${k}.jpg`, width: 1200, height: 630, alt: m.title[k] };
  return {
    title: path ? m.title[k] : { absolute: m.title[k] }, description: m.desc[k],
    alternates: { canonical: url, languages: { ar: `/ar${path}`, en: `/en${path}`, "x-default": `/ar${path}` }, ...(m.md ? { types: { "text/markdown": `/md/${k}${path || "/home"}.md` } } : {}) },
    openGraph: { type: m.type ?? "website", url, title: m.title[k], description: m.desc[k], siteName: brand.name[k], locale: k === "ar" ? "ar_EG" : "en_GB", alternateLocale: k === "ar" ? "en_GB" : "ar_EG", images: [image], ...(m.published ? { publishedTime: m.published } : {}) } as Metadata["openGraph"],
    twitter: { card: "summary_large_image", title: m.title[k], description: m.desc[k], images: [image.url] }, robots: m.index === false ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large" },
  };
}
export const JsonLd = ({ data }: { data: object }) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ "@context": "https://schema.org", ...data }).replace(/</g, "\\u003c") }} />;
export const orgLd = (l: string) => ({ "@type": "Organization", "@id": abs("/#org"), name: brand.name[loc(l)], alternateName: [brand.name.ar, brand.name.en, brand.searchName.ar], url: brand.url, logo: abs("/icon-512.png"), description: brand.description[loc(l)], areaServed: brand.countries.map((c) => ({ "@type": "Country", identifier: c, name: new Intl.DisplayNames([loc(l)], { type: "region" }).of(c) })), ...(isSet(brand.contact.email) ? { email: brand.contact.email } : {}), ...(isSet(brand.contact.phone) ? { telephone: brand.contact.phone } : {}), ...(Object.values(brand.social).some(isSet) ? { sameAs: Object.values(brand.social).filter(isSet) } : {}) });
export const siteLd = (l: string) => ({ "@type": "WebSite", "@id": abs("/#site"), url: abs(`/${loc(l)}`), name: brand.name[loc(l)], inLanguage: loc(l), publisher: { "@id": abs("/#org") } });
export const faqLd = (l: string, qa: { q: L; a: L }[]) => ({ "@type": "FAQPage", inLanguage: loc(l), mainEntity: qa.map((x) => ({ "@type": "Question", name: x.q[loc(l)], acceptedAnswer: { "@type": "Answer", text: x.a[loc(l)] } })) });
export const serviceLd = (l: string, name: string, desc: string, path: string, areas: string[] = [...brand.countries]) => ({ "@type": "Service", name, description: desc, serviceType: name, provider: { "@id": abs("/#org") }, areaServed: areas.map((c) => ({ "@type": "Country", identifier: c })), url: abs(`/${loc(l)}${path}`) });
/** Visible breadcrumb and its structured data from the same list. */
export function Crumbs({ l, items }: { l: string; items: { href: string; t: L }[] }) {
  const k = loc(l), all = [{ href: "/", t: { ar: "الرئيسية", en: "Home" } }, ...items];
  return <><nav aria-label={k === "ar" ? "مسار الصفحة" : "Breadcrumb"}><ol className="flex flex-wrap items-center gap-x-2 text-sm font-medium">{all.map((x, i) => <li key={x.href} className="flex items-center gap-x-2">{i > 0 && <span aria-hidden className="h-0.5 w-4 bg-current opacity-50" />}{i < all.length - 1 ? <Link href={x.href} className="inline-flex min-h-9 items-center underline-offset-4 hover:underline">{x.t[k]}</Link> : <span aria-current="page">{x.t[k]}</span>}</li>)}</ol></nav>
    <JsonLd data={{ "@type": "BreadcrumbList", itemListElement: all.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.t[k], item: abs(`/${k}${x.href === "/" ? "" : x.href}`) })) }} /></>;
}
