/** Checks every content file: both languages, lengths, links, image keys and figures against the seed. Run: npx tsx scripts/check-content.ts */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { LEGAL, NAV } from "../src/config/nav";
import { SERVICES_INDEX } from "../src/config/services-index";
import { PAGE_ANSWERS } from "../src/content/answers";
import { POSTS } from "../src/content/blog";
import { COUNTRY_CONTENT, PRICE_NOTE } from "../src/content/countries";
import { AUDIENCES, HELP } from "../src/content/help";
import images from "../src/content/images.json";
import { LEGAL_DOCS } from "../src/content/legal";
import { SERVICE_COMPARE, SERVICE_DETAILS } from "../src/content/services";
import { COUNTRIES, ruleFor } from "../src/server/seed/data";

const LANGS = ["ar", "en"] as const, BLOG = path.join(__dirname, "../src/content/blog"), LAST_DATE = "2026-12-24";
const problems: string[] = [];
const check = (ok: boolean, where: string, what: string) => { if (!ok) problems.push(`${where}: ${what}`); };
/** Words that contain a letter or digit, without table pipes, links' targets or markup. */
const words = (s: string) => s.replace(/```[\s\S]*?```/g, " ").replace(/\]\([^)]*\)/g, "]").split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
const within = (n: number, lo: number, hi: number, where: string, what: string) => check(n >= lo && n <= hi, where, `${what} is ${n}, expected ${lo} to ${hi}`);

const helpSlugs = new Set(HELP.map((a) => a.slug)), postSlugs = new Set(POSTS.map((p) => p.slug));
const routes = new Set([
  "/", "/track", "/sign-in", "/sign-up", ...NAV.map((n) => n.href), ...LEGAL.map((n) => n.href),
  ...SERVICES_INDEX.map((s) => `/services/${s.slug}`), ...COUNTRY_CONTENT.map((c) => `/coverage/${c.slug}`),
  ...[...postSlugs].map((s) => `/blog/${s}`), ...[...helpSlugs].map((s) => `/help/${s}`),
]);
const link = (href: string, where: string) => check(/^https:\/\//.test(href) || routes.has(href.replace(/[?#].*$/, "")), where, `unknown link ${href}`);
const image = (key: string, where: string) => check(key in images, where, `unknown image ${key}`);
const unique = (keys: string[], where: string) => check(new Set(keys).size === keys.length, where, "duplicate slug or id");

/** Walks any content value: every {ar, en} pair must be filled, equally long when it is a list, and free of em dashes. */
function walk(v: unknown, where: string): void {
  if (!v || typeof v !== "object") return;
  if ("ar" in v || "en" in v) {
    const pair = v as Record<"ar" | "en", unknown>;
    for (const lang of LANGS) {
      const items = Array.isArray(pair[lang]) ? pair[lang] : [pair[lang]];
      check(items.length > 0 && items.every((i) => typeof i === "string" && i.trim() !== ""), where, `${lang} is missing or empty`);
      check(!items.some((i) => String(i).includes("—")), where, `${lang} has an em dash`);
    }
    if (Array.isArray(pair.ar) && Array.isArray(pair.en) && !where.endsWith("keywords")) check(pair.ar.length === pair.en.length, where, `lists differ in length (${pair.ar.length} and ${pair.en.length})`);
    return;
  }
  for (const [k, child] of Object.entries(v)) walk(child, `${where}.${k}`);
}
const answer = (a: { ar: string; en: string }, where: string) => LANGS.forEach((l) => within(words(a[l]), 40, 60, where, `${l} answer words`));
const description = (d: { ar: string; en: string }, where: string) => LANGS.forEach((l) => within([...d[l]].length, 140, 160, where, `${l} description characters`));

for (const post of POSTS) {
  const at = `blog/${post.slug}`;
  walk(post, at); answer(post.answer, at); description(post.description, at); image(post.image, at);
  within(post.faq.length, 2, 3, at, "faq count");
  check(/^2026-12-\d\d$/.test(post.date) && post.date <= LAST_DATE, at, `date ${post.date}`);
  post.related.forEach((r) => check(postSlugs.has(r) && r !== post.slug, at, `unknown related post ${r}`));
  post.sources.forEach((s) => check(s.url.startsWith("https://"), at, `source is not https: ${s.url}`));
  for (const lang of LANGS) {
    const file = path.join(BLOG, `${post.slug}.${lang}.mdx`), where = `${at}.${lang}`;
    if (!existsSync(file)) { check(false, where, "body is missing"); continue; }
    const body = readFileSync(file, "utf8");
    within(words(body), 900, 1400, where, "body words");
    check(body.startsWith("## ") && !/^# /m.test(body.replace(/```[\s\S]*?```/g, "")), where, "body must start at h2 and have no h1");
    check(/^\|\s*:?-{3}/m.test(body), where, "no table");
    check(!body.includes("—"), where, "em dash");
    for (const m of body.matchAll(/\]\(([^)\s]+)\)/g)) link(m[1]!, where);
  }
}
for (const f of readdirSync(BLOG).filter((n) => n.endsWith(".mdx"))) check(postSlugs.has(f.replace(/\..*$/, "")), `blog/${f}`, "no metadata for this body");
unique(POSTS.map((p) => p.slug), "blog");

const audiences = new Set(AUDIENCES.map((a) => a.id));
walk(AUDIENCES, "help.audiences"); unique(HELP.map((a) => a.slug), "help");
for (const a of HELP) {
  const at = `help/${a.slug}`;
  walk(a, at); check(audiences.has(a.audience), at, "unknown audience"); check(a.body.length > 0, at, "empty body");
  a.related.forEach((r) => check(helpSlugs.has(r) && r !== a.slug, at, `unknown related article ${r}`));
  a.links?.forEach((l) => link(l.href, at));
}

LEGAL.forEach((l) => check(LEGAL_DOCS.some((d) => `/${d.slug}` === l.href), "legal", `no document for ${l.href}`));
for (const d of LEGAL_DOCS) {
  const at = `legal/${d.slug}`;
  walk(d, at); description(d.description, at); unique(d.sections.map((s) => s.id), at);
  check(d.updated <= LAST_DATE, at, `date ${d.updated}`);
}

check(SERVICES_INDEX.every((s) => SERVICE_DETAILS.some((d) => d.slug === s.slug)) && SERVICE_DETAILS.length === SERVICES_INDEX.length, "services", "list differs from services-index");
for (const s of SERVICE_DETAILS) { walk(s, `services/${s.slug}`); answer(s.answer, `services/${s.slug}`); image(s.image, `services/${s.slug}`); }
const unit = Object.fromEntries(COUNTRIES.map((c) => [c.code, c.u]));
for (const row of SERVICE_COMPARE) {
  const at = `services.compare/${row.slug}`; walk(row, at);
  if (!row.rule) continue;
  const r = ruleFor(unit.EG!, row.rule, "car");
  check(row.baseEgp === r.baseMinor / 100 && row.includedKm === r.includedKm && row.perKmEgp === r.perKmMinor / 100, at, `figures differ from the seed: ${r.baseMinor / 100}, ${r.includedKm} km, ${r.perKmMinor / 100}/km`);
}

walk(PRICE_NOTE, "countries.note");
for (const seed of COUNTRIES) {
  const c = COUNTRY_CONTENT.find((x) => x.code === seed.code);
  if (!c) { check(false, "countries", `${seed.code} is missing`); continue; }
  const at = `countries/${c.slug}`, r = ruleFor(seed.u, "same_day", "car"), scale = 10 ** c.decimals;
  walk(c, at); answer(c.answer, at); image(c.image, at);
  check(c.cities.join() === seed.cities.map((x) => x[0]).join(), at, "cities differ from the seed");
  check(c.taxPct * 100 === seed.tax && c.currency === seed.currency && c.timezone === seed.tz, at, "tax, currency or time zone differs from the seed");
  check(c.codLimit * scale === seed.u * 5000 && c.driverCashLimit * scale === seed.u * 8000, at, "cash limits differ from the seed");
  check(r.baseMinor > 0, at, "no same-day price in the seed");
}
for (const [key, a] of Object.entries(PAGE_ANSWERS)) { walk(a, `answers/${key}`); answer(a.answer, `answers/${key}`); check(routes.has(`/${key}`), `answers/${key}`, "unknown page"); }

console.log(problems.length ? `${problems.join("\n")}\n\n${problems.length} problems` : `Content OK: ${POSTS.length} posts, ${HELP.length} help articles, ${LEGAL_DOCS.length} legal pages, ${SERVICE_DETAILS.length} services, ${COUNTRY_CONTENT.length} countries`);
process.exit(problems.length ? 1 : 0);
