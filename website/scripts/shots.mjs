/**
 * Look at the work. One browser, one page load per variant, one contact sheet per selector.
 * node scripts/shots.mjs <path[,path]> <out> [--w=390,1440] [--l=ar,en] [--t=light,dark] [--sel=#a,#b] [--at=0,.5,1] [--wait=ms] [--settle=ms] [--still] [--full] [--state=file] [--cols=3] [--cw=640]
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
const [, , paths = "/", out = "shot", ...rest] = process.argv, o = Object.fromEntries(rest.map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || "1"]; }));
const list = (k, d) => (o[k] ?? d).split(","), base = o.base ?? "http://localhost:3000", dir = process.env.SHOTS_DIR ?? "D:/daffa-tools/shots", issues = new Set(), sheets = new Map();
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
for (const w of list("w", "1440")) for (const l of list("l", "ar")) for (const t of list("t", "light")) {
  const c = await b.newContext({ viewport: { width: +w, height: +(o.h ?? (+w < 500 ? 844 : +w < 900 ? 1024 : 900)) }, colorScheme: t, reducedMotion: o.still ? "reduce" : "no-preference", hasTouch: +w < 500, isMobile: +w < 500, storageState: o.state });
  await c.addInitScript(() => localStorage.setItem("daffa-privacy", "1"));
  const g = await c.newPage(); let where = "";
  g.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver|preload|Download the React|THREE.Clock/.test(m.text())) issues.add(`${where} ${m.text().slice(0, 260)}`); });
  g.on("pageerror", (e) => issues.add(`${where} PAGE ${e.message.slice(0, 260)}`)); g.on("response", (r) => { if (r.status() >= 400) issues.add(`${where} ${r.status()} ${r.url().slice(0, 140)}`); });
  for (const p of paths.split(",")) for (let turn = 1; turn <= 3; turn++) try {
    where = `${p} ${w}/${l}/${t}`; try { await g.goto(`${base}/${l}${p === "/" ? "" : p}`, { waitUntil: "domcontentloaded", timeout: 120000 }); } catch (e) { throw e; } await g.waitForLoadState("load", { timeout: 20000 }).catch(() => issues.add(`${where} slow load`)); if (o.full) { const h = await g.evaluate(() => document.documentElement.scrollHeight); for (let y = 0; y < h; y += 1100) { await g.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), y); await g.waitForTimeout(90); } await g.evaluate(() => scrollTo(0, 0)); } await g.waitForTimeout(+(o.wait ?? 1200));
    for (const sel of o.sel ? o.sel.split(",") : [null]) for (const a of sel ? list("at", "0,.25,.5,.75,1") : o.at ? list("at") : ["0"]) {
      const y = await g.evaluate(([s, a]) => { if (!s) return Math.max(0, document.documentElement.scrollHeight - innerHeight) * a; const e = document.querySelector(s); if (!e) return -1; const r = e.getBoundingClientRect(); return r.top + scrollY + Math.max(0, r.height - innerHeight) * a; }, [sel, +a]);
      if (y < 0) { issues.add(`${where} missing ${sel}`); break; }
      if (sel || +a) { const cur = await g.evaluate(() => scrollY), n = 6; for (let i = 1; i <= n; i++) { await g.evaluate((v) => scrollTo({ top: v, behavior: "instant" }), cur + ((y - cur) * i) / n); await g.waitForTimeout(40); } await g.waitForTimeout(+(o.settle ?? 750)); }
      const key = sel ? `${out}-${sel.replace(/\W/g, "")}` : out; (sheets.get(key) ?? sheets.set(key, []).get(key)).push(await g.screenshot({ fullPage: !!o.full }));
    }
    const over = await g.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (over > 0) issues.add(`${where} OVERFLOW ${over}px`); break;
  } catch (e) { if (turn === 3) issues.add(`${where} ${e.message.slice(0, 160)}`); /* the dev server reloads pages while files change: try again */ }
  await c.close();
}
await b.close();
for (const [k, shots] of sheets) {
  const cols = Math.min(shots.length, +(o.cols ?? 3)), cw = +(o.cw ?? (shots.length < 2 ? 1440 : 640)), ims = await Promise.all(shots.map((s) => sharp(s).resize({ width: cw, withoutEnlargement: true }).toBuffer({ resolveWithObject: true }))), rh = Math.max(...ims.map((i) => i.info.height)), f = `${dir}/${k}.jpg`;
  await sharp({ create: { width: (cw + 8) * cols, height: (rh + 8) * Math.ceil(ims.length / cols), channels: 3, background: "#888" } }).composite(ims.map((i, n) => ({ input: i.data, left: (n % cols) * (cw + 8), top: Math.floor(n / cols) * (rh + 8) }))).jpeg({ quality: 82 }).toFile(f); console.log(f);
}
if (issues.size) console.log("ISSUES\n" + [...issues].join("\n"));
