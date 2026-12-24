import { brand } from "@/config/brand";
import { PAGE_ANSWERS } from "@/content/answers";
import { POSTS } from "@/content/blog";
import { COUNTRY_CONTENT } from "@/content/countries";
import { SERVICE_DETAILS } from "@/content/services";
import { KEY_PAGES } from "@/lib/pages";
import { COUNTRIES } from "@/lib/prices";
import { abs } from "@/lib/seo";
export const dynamic = "force-static";
const u = (p: string) => abs(`/md/en/${p}.md`);
export const GET = () => new Response(`# ${brand.name.en} (${brand.name.ar})

> ${brand.description.en}

${brand.name.en} owns no vehicles. Independent drivers deliver with their own bikes, cars and vans. It serves ${COUNTRIES.map((c) => c.en).join(", ")}. Every page exists in Arabic (primary) and English; swap /en/ for /ar/ in any link below. The company is new: this site publishes no customer counts, ratings or partner claims.

## Key pages
${KEY_PAGES.map((k) => `- [${PAGE_ANSWERS[k].question.en}](${u(k)})`).join("\n")}

## Services
${SERVICE_DETAILS.map((s) => `- [${s.slug.replace(/-/g, " ")}](${u(`services/${s.slug}`)})`).join("\n")}

## Countries
${COUNTRY_CONTENT.map((c) => `- [${c.question.en}](${u(`coverage/${c.slug}`)})`).join("\n")}

## Articles
${POSTS.map((p) => `- [${p.title.en}](${u(`blog/${p.slug}`)}): ${p.description.en}`).join("\n")}

## For developers
- [API documentation](${abs("/en/api-docs")})
- [OpenAPI document](${abs("/api/docs")})
`, { headers: { "content-type": "text/plain; charset=utf-8" } });
