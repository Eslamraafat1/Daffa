/** Lighthouse mobile on the production build. npm run lighthouse -- http://localhost:3100 [ar|en] [path,path]   Prints real numbers and fails below the gates. */
import { launch } from "chrome-launcher"; import lighthouse from "lighthouse"; import { mkdirSync, writeFileSync } from "node:fs";
const [, , base = "http://localhost:3100", l = "ar", only] = process.argv, paths = only ? only.split(",") : ["", "/pricing", "/merchants", "/blog/what-shipping-costs"]; mkdirSync("test-results/lighthouse", { recursive: true }); let bad = 0; const rows = [];
for (const p of paths) {
  const c = await launch({ chromeFlags: ["--headless=new", "--no-first-run"] });
  try {
    const { lhr, report } = await lighthouse(`${base}/${l}${p}`, { port: c.port, output: "html", logLevel: "error", onlyCategories: ["performance", "accessibility", "best-practices", "seo"] });
    const s = (k) => Math.round((lhr.categories[k]?.score ?? 0) * 100), a = lhr.audits, js = (a["network-requests"].details?.items ?? []).filter((x) => x.resourceType === "Script").reduce((n, x) => n + x.transferSize, 0) / 1024;
    const r = { page: `/${l}${p}`, perf: s("performance"), a11y: s("accessibility"), best: s("best-practices"), seo: s("seo"), LCPs: +(a["largest-contentful-paint"].numericValue / 1000).toFixed(2), CLS: +a["cumulative-layout-shift"].numericValue.toFixed(3), TBTms: Math.round(a["total-blocking-time"].numericValue), jsKB: Math.round(js) };
    if (r.perf < 90 || r.a11y < 95 || r.best < 95 || r.seo < 100 || r.LCPs > 2.5 || r.CLS > 0.05 || r.TBTms > 200) bad++; rows.push(r); writeFileSync(`test-results/lighthouse/${l}${p.replace(/\//g, "_") || "_home"}.html`, report);
    for (const k of Object.values(lhr.categories).flatMap((x) => x.auditRefs)) { const x = a[k.id]; if (k.weight > 0 && x.score !== null && x.score < 0.9) console.log(`  ${r.page} ${k.id} ${x.displayValue ?? ""} ${(x.details?.items ?? []).slice(0, 3).map((i) => i.node?.selector ?? i.source?.url ?? i.description ?? "").filter(Boolean).join(" | ").slice(0, 300)}`); }
  } finally { await c.kill(); }
}
console.table(rows); if (bad) { console.log(`${bad} of ${rows.length} pages below a gate`); process.exitCode = 1; }
