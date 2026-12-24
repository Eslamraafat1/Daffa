import { POSTS } from "@/content/blog";
import { COUNTRY_CONTENT } from "@/content/countries";
import { HELP } from "@/content/help";
import { LEGAL_DOCS } from "@/content/legal";
import { SERVICE_DETAILS } from "@/content/services";
import type { PageKey } from "@/content/answers";
/** Every public, indexable page. Sitemap, Markdown versions, llms.txt and the OG image script all read this list. */
export const KEY_PAGES: PageKey[] = ["how-it-works", "merchants", "drivers", "services", "coverage", "pricing", "platform", "track", "about", "app"];
export type PageRow = { path: string; image?: string; mod?: string };
export const PAGES: PageRow[] = [
  { path: "", image: "hero" }, ...KEY_PAGES.map((k) => ({ path: `/${k}` })),
  ...SERVICE_DETAILS.map((s) => ({ path: `/services/${s.slug}` })), ...COUNTRY_CONTENT.map((c) => ({ path: `/coverage/${c.slug}`, image: c.image })),
  { path: "/blog" }, ...POSTS.map((p) => ({ path: `/blog/${p.slug}`, image: p.image, mod: p.date })), { path: "/help" }, ...HELP.map((h) => ({ path: `/help/${h.slug}` })), { path: "/contact", image: "contact" }, { path: "/api-docs" }, ...LEGAL_DOCS.map((d) => ({ path: `/${d.slug}`, mod: d.updated })),
];
