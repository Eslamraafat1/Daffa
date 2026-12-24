/** Crawls a running site without a browser: status, one h1, canonical, hreflang, share card, structured data, every internal link and anchor. npm run check:site -- http://localhost:3100 */
import { existsSync } from "node:fs";
import { PAGES } from "../src/lib/pages";
const base = process.argv[2] ?? "http://localhost:3000", bad: string[] = [], links = new Map<string, Set<string>>(), ids = new Map<string, Set<string>>(), titles = new Map<string, string>(), un = (s: string) => s.replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/&quot;/g, '"');
async function page(url: string) {
  const r = await fetch(base + url), h = await r.text(), say = (m: string) => bad.push(`${url}: ${m}`); if (r.status !== 200) return say(`status ${r.status}`);
  const l = url.slice(1, 3), body = h.replace(/<script[\s\S]*?<\/script>/g, ""), one = (re: RegExp) => re.exec(h)?.[1];
  const h1 = body.match(/<h1[\s>]/g)?.length ?? 0; if (h1 !== 1) say(`${h1} h1`);
  const t = un(one(/<title>([^<]*)<\/title>/) ?? ""), d = un(one(/<meta name="description" content="([^"]*)"/) ?? ""); if (!t || t.length > 75) say(`title ${t.length} characters`); if (d.length < 50 || d.length > 175) say(`description ${d.length} characters`); if (titles.has(l + t)) say(`same title as ${titles.get(l + t)}`); titles.set(l + t, url);
  if (!one(/<link rel="canonical" href="([^"]*)"/)?.endsWith(url)) say("canonical"); for (const x of ["ar", "en", "x-default"]) if (!new RegExp(`hrefLang="${x}"`, "i").test(h)) say(`hreflang ${x}`);
  const og = one(/<meta property="og:image" content="([^"]*)"/); if (!og || !existsSync(`public${new URL(og).pathname}`)) say(`share image ${og}`); if (/noindex/.test(one(/<meta name="robots" content="([^"]*)"/) ?? "")) say("noindex");
  for (const m of h.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) try { JSON.parse(m[1]!); } catch { say("broken JSON-LD"); }
  for (const m of body.matchAll(/<img(?![^>]*\salt=)[^>]*>/g)) say(`image without alt ${m[0].slice(0, 80)}`); if (/MISSING_MESSAGE|undefined<|\[object Object\]|NaN/.test(body)) say("missing text"); if (/style="[^"]*opacity:\s*0[;"]/.test(body.replace(/aria-hidden="true"[^>]*>/g, ""))) say("text hidden before JavaScript");
  ids.set(url, new Set([...body.matchAll(/\sid="([^"]+)"/g)].map((m) => un(m[1]!)))); for (const m of body.matchAll(/<a[^>]*\shref="([^"]+)"/g)) { const u = un(m[1]!); if (u.startsWith("/") || u.startsWith("#")) { const f = u.startsWith("#") ? url + u : u; (links.get(f) ?? links.set(f, new Set()).get(f)!).add(url); } }
}
async function pool<T>(xs: T[], n: number, f: (x: T) => Promise<unknown>) { const q = [...xs]; await Promise.all(Array.from({ length: n }, async () => { while (q.length) await f(q.shift()!); })); }
(async () => {
  const urls = PAGES.flatMap((p) => [`/ar${p.path}`, `/en${p.path}`]); await pool(urls, 6, page);
  const rest = [...new Set([...links.keys()].map((x) => x.split("#")[0]!))].filter((x) => !ids.has(x)); await pool(rest, 6, async (x) => { const r = await fetch(base + x, { redirect: "follow" }); if (r.status >= 400) bad.push(`${x}: status ${r.status}, linked from ${[...(links.get(x) ?? [])].slice(0, 3).join(" ")}`); });
  for (const [x, from] of links) { const [p, a] = x.split("#"); if (a && ids.has(p!) && !ids.get(p!)!.has(decodeURIComponent(a))) bad.push(`${x}: no such anchor, linked from ${[...from][0]}`); }
  for (const x of ["/robots.txt", "/sitemap.xml", "/llms.txt", "/manifest.webmanifest", "/sw.js", "/favicon.ico", "/api/docs", "/md/ar/home.md", "/md/en/pricing.md"]) { const r = await fetch(base + x); if (!r.ok) bad.push(`${x}: status ${r.status}`); }
  const rules = [...(await (await fetch(`${base}/robots.txt`)).text()).matchAll(/^Disallow: (\S+)/gm)].map((m) => m[1]!), blocked = (u: string) => rules.some((r) => (r.endsWith("$") ? u === r.slice(0, -1) : u.startsWith(r)));
  for (const u of urls) if (blocked(u)) bad.push(`${u}: robots.txt blocks a public page`); for (const u of ["/ar/merchant", "/en/merchant/orders", "/ar/ops"]) if (!blocked(u)) bad.push(`${u}: robots.txt does not block a private page`);
  const nf = await fetch(`${base}/ar/no-such-page`); if (nf.status !== 404) bad.push(`missing pages answer ${nf.status}, not 404`);
  console.log(`${urls.length} pages, ${links.size} internal links, ${rest.length} other addresses`); if (bad.length) { console.log(`${bad.length} problems\n${bad.join("\n")}`); process.exit(1); } console.log("No problems");
})();
