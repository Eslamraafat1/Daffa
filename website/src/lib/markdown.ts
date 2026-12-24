import { readFile } from "node:fs/promises";
import path from "node:path";
import { brand } from "@/config/brand";
import { PAGE_ANSWERS } from "@/content/answers";
import { POSTS, postBySlug } from "@/content/blog";
import { COUNTRY_CONTENT, countryBySlug } from "@/content/countries";
import { SERVICE_DETAILS } from "@/content/services";
import { formatMoney } from "@/contract/money";
import { NAV } from "@/config/nav";
import { KEY_PAGES } from "./pages";
import { cash, COUNTRIES, example } from "./prices";
import { abs } from "./seo";
type K = "ar" | "en";
export const MD_PATHS = ["home", ...KEY_PAGES, "blog", ...SERVICE_DETAILS.map((s) => `services/${s.slug}`), ...COUNTRY_CONTENT.map((c) => `coverage/${c.slug}`), ...POSTS.map((p) => `blog/${p.slug}`)];
const foot = (k: K, p: string) => `\n---\n${k === "ar" ? "الصفحة الأصلية" : "Original page"}: ${abs(`/${k}${p === "home" ? "" : `/${p}`}`)}\n`;
const qa = (k: K, xs: { q: Record<K, string>; a: Record<K, string> }[]) => xs.map((x) => `### ${x.q[k]}\n\n${x.a[k]}\n`).join("\n");
/** The same words visitors see, without layout. */
export async function markdown(k: K, p: string): Promise<string | null> {
  const ar = k === "ar", [a, b] = p.split("/");
  if (p === "home") return `# ${brand.name[k]}\n\n> ${brand.tagline[k]}\n\n${brand.description[k]}\n\n## ${ar ? "الصفحات" : "Pages"}\n\n${NAV.map((n) => `- [${n.label[k]}](${abs(`/${k}${n.href}`)}): ${n.hint[k]}`).join("\n")}\n${foot(k, p)}`;
  if (p === "blog") return `# ${ar ? "المدوّنة" : "Blog"}\n\n${POSTS.map((x) => `- [${x.title[k]}](${abs(`/md/${k}/blog/${x.slug}.md`)}): ${x.description[k]}`).join("\n")}\n${foot(k, p)}`;
  if (a === "blog" && b) { const x = postBySlug(b); if (!x) return null; const body = await readFile(path.join(process.cwd(), "src/content/blog", `${x.slug}.${k}.mdx`), "utf8"); return `# ${x.title[k]}\n\n${x.date}\n\n${x.answer[k]}\n\n${body.replace(/\]\((\/[^)]*)\)/g, (_, u: string) => `](${abs(`/${k}${u}`)})`)}\n\n${qa(k, x.faq)}${foot(k, p)}`; }
  if (a === "coverage" && b) { const c = countryBySlug(b); if (!c) return null; const n = COUNTRIES.find((x) => x.code === c.code)!; return `# ${ar ? `الشحن في ${n.ar}` : `Shipping in ${n.en}`}\n\n## ${c.question[k]}\n\n${c.answer[k]}\n\n- ${ar ? "العملة" : "Currency"}: ${c.currencyName[k]} (${c.currency})\n- ${ar ? "الضريبة" : "Tax"}: ${c.taxPct}%\n- ${ar ? "أقصى تحصيل للطلب" : "Most cash per order"}: ${formatMoney(c.codLimit * 10 ** c.decimals, c.currency, k)}\n\n${c.money[k]}\n\n${c.tax[k]}\n\n## ${c.address.title[k]}\n\n${c.address.body[k]}\n\n${qa(k, c.faq)}${foot(k, p)}`; }
  if (a === "services" && b) { const s = SERVICE_DETAILS.find((x) => x.slug === b); if (!s) return null; return `# ${s.question[k]}\n\n${s.answer[k]}\n\n${s.steps.map((x, i) => `${i + 1}. **${x.t[k]}**: ${x.b[k]}`).join("\n")}\n\n## ${ar ? "الحدود" : "Limits"}\n\n${s.limits.map((x) => `- **${x.k[k]}**: ${x.v[k]}`).join("\n")}\n\n## ${ar ? "ما لا تشمله" : "Not covered"}\n\n${s.notCovered[k].map((x) => `- ${x}`).join("\n")}\n\n${qa(k, s.faq)}${foot(k, p)}`; }
  const ans = PAGE_ANSWERS[p as keyof typeof PAGE_ANSWERS]; if (!ans) return null; const nav = NAV.find((n) => n.href === `/${p}`);
  const prices = p === "pricing" ? `\n## ${ar ? "أمثلة محسوبة" : "Worked examples"}\n\n| ${ar ? "البلد | الطلب | تدفع | للسائق" : "Country | Order | You pay | Driver gets"} |\n|---|---|---|---|\n${COUNTRIES.map((c) => { const q = example(c.code, "same_day", "car", 12, 2); return `| ${c[k]} | ${ar ? "سيارة، 12 كم، 2 كجم، في اليوم نفسه" : "Car, 12 km, 2 kg, same day"} | ${cash(q, q.priceMinor, k)} | ${cash(q, q.driverPayoutMinor, k)} |`; }).join("\n")}\n` : "";
  return `# ${nav?.label[k] ?? ans.question[k]}\n\n## ${ans.question[k]}\n\n${ans.answer[k]}\n\n${ans.facts.map((f) => `- **${f.term[k]}**: ${f.text[k]}`).join("\n")}\n${prices}${foot(k, p)}`;
}
