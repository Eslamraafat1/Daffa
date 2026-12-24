/**
 * Photographs the running web build at phone sizes. Needs the website on :3000 and `npm run web:serve`.
 * Paths may hold :order, :done, :live or :failed for a real parcel in that state.
 *   node scripts/shots.mjs <out> --as=driver --path=/driver,/driver/route [--l=ar,en] [--t=light,dark] [--still] [--w=390 --h=844] [--wait=ms] [--sheet]
 */
import { chromium } from "playwright-core"; import sharp from "sharp"; import { mkdirSync } from "node:fs";
const [, , out = "shot", ...rest] = process.argv, o = Object.fromEntries(rest.map((a) => { const [k, ...v] = a.replace(/^--/, "").split("="); return [k, v.join("=") || "1"]; }));
const base = o.base ?? "http://localhost:8090", dir = o.dir ?? ".shots", list = (k, d) => (o[k] ?? d).split(","), issues = new Set(), shots = []; mkdirSync(dir, { recursive: true });
export const USERS = { driver: "driver@demo.daffa.example", merchant: "merchant@demo.daffa.example", applicant: "applicant@demo.daffa.example" };
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] });
let cookies;
for (const l of list("l", "ar")) for (const t of list("t", "light")) {
  const c = await b.newContext({ baseURL: base, viewport: { width: +(o.w ?? 390), height: +(o.h ?? 844) }, deviceScaleFactor: +(o.dpr ?? 2), isMobile: true, hasTouch: true, colorScheme: t, locale: l === "ar" ? "ar-EG" : "en-GB", timezoneId: "Africa/Cairo", reducedMotion: o.still ? "reduce" : "no-preference", geolocation: { latitude: 30.0459, longitude: 31.2243 }, permissions: ["geolocation", "camera"] });
  await c.addInitScript((lang) => { if (!localStorage.getItem("daffa.prefs")) localStorage.setItem("daffa.prefs", JSON.stringify({ lang, theme: "system", onboarded: true })); }, l);
  if (o.as) { if (cookies) await c.addCookies(cookies); else { const r = await c.request.post("/api/auth/sign-in/email", { data: { email: USERS[o.as], password: "Daffa-demo-2026" }, headers: { origin: base } }); if (!r.ok()) throw new Error(`sign in ${r.status()} ${await r.text()}`); cookies = await c.cookies(); } }
  const g = await c.newPage(); let where = ""; g.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/GPU stall|GL Driver|WebGL/.test(m.text())) issues.add(`${where} ${m.text().slice(0, 1800)}`); }); g.on("pageerror", (e) => issues.add(`${where} PAGE ${e.message.slice(0, 400)}`)); g.on("response", (r) => { if (r.status() >= 400) issues.add(`${where} ${r.status()} ${r.url().slice(0, 140)}`); });
  const fill = async (p) => { for (const [k, url] of [[":order", "/orders?limit=1"], [":done", "/orders?limit=1&status=delivered"], [":live", "/orders?limit=1&status=out_for_delivery"], [":failed", "/orders?limit=1&status=delivery_failed"]]) if (p.includes(k)) { const r = await (await c.request.get(`/api/v1${url}`)).json(), x = r.items?.[0]; p = p.replace(k, p.startsWith("/track") ? (x?.code ?? "") : (x?.id ?? "")); } return p; };
  for (const raw of list("path", "/")) { const p = await fill(raw); where = `${p} ${l}/${t}`; await g.goto(p, { waitUntil: "load" }); await g.waitForFunction(() => document.querySelector("#root")?.textContent && !document.querySelector("[role=progressbar]"), null, { timeout: 60_000 }).catch(() => issues.add(`${where} STILL LOADING`)); await g.waitForTimeout(+(o.wait ?? 2500)); const buf = await g.screenshot(); shots.push(buf); const over = await g.evaluate(() => document.documentElement.scrollWidth - innerWidth); if (over > 0) issues.add(`${where} OVERFLOW ${over}`); }
  await c.close();
}
await b.close();
const cols = Math.min(shots.length, +(o.cols ?? 4)), w = +(o.cw ?? 420), im = await Promise.all(shots.map((s) => sharp(s).resize({ width: w }).toBuffer({ resolveWithObject: true }))), h = Math.max(...im.map((i) => i.info.height));
await sharp({ create: { width: cols * (w + 10), height: Math.ceil(im.length / cols) * (h + 10), channels: 3, background: "#777" } }).composite(im.map((i, n) => ({ input: i.data, left: (n % cols) * (w + 10), top: Math.floor(n / cols) * (h + 10) }))).jpeg({ quality: 85 }).toFile(`${dir}/${out}.jpg`);
console.log(`${dir}/${out}.jpg`, issues.size ? `\nISSUES\n${[...issues].join("\n")}` : "clean");
