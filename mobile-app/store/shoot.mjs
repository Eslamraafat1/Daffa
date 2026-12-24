/**
 * Photographs the running app with the seeded demo data: store screenshots, and clean captures for the website.
 *   node store/shoot.mjs captures|iphone|play [--l=ar,en] [--only=offer,route]
 * It works the demo accounts for real: it writes one waybill, takes the driver on shift, accepts and delivers one parcel.
 * Needs the website with demo data on :3000 and the app on :8790 (npm run web:build, npm run web:serve).
 */
import { chromium } from "playwright-core"; import sharp from "sharp"; import { mkdirSync } from "node:fs"; import path from "node:path";
const [, , set = "captures", ...rest] = process.argv, o = Object.fromEntries(rest.map((a) => { const [k, v = "1"] = a.replace(/^--/, "").split("="); return [k, v]; }));
const SETS = { captures: [390, 844, 2, "captures"], iphone: [440, 956, 3, "screenshots/iphone"], play: [432, 768, 2.5, "screenshots/play"] };
const [w, h, dpr, folder] = SETS[set], base = o.base ?? "http://localhost:8790", only = o.only?.split(","), want = (n) => !only || only.includes(n), log = (...x) => console.log(...x);
/* The stores show these, in this order. */
const STORE = ["merchant-home", "new-order", "waybill", "tracking", "wallet", "driver-home", "offer", "route"];
const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] });
const here = { latitude: 30.0459, longitude: 31.2243 }, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function account(user) {
  const c = await b.newContext({ baseURL: base }), r = await c.request.post("/api/auth/sign-in/email", { data: { email: `${user}@demo.daffa.example`, password: "Daffa-demo-2026" }, headers: { origin: base }, timeout: 60_000 }); if (!r.ok()) throw new Error(`${user}: ${r.status()} ${await r.text()}`);
  const cookies = await c.cookies(), call = async (method, url, data) => { const x = await c.request.fetch(`/api/v1${url}`, { method, data, timeout: 60_000, headers: { origin: base, ...(method === "POST" ? { "idempotency-key": crypto.randomUUID() } : {}) } }); const j = await x.json(); if (!x.ok()) throw new Error(`${method} ${url} ${x.status()} ${JSON.stringify(j)}`); return j; };
  return { cookies, get: (u) => call("GET", u), post: (u, d = {}) => call("POST", u, d) };
}
const merchant = await account("merchant"), driver = await account("driver"), dispatch = await account("dispatch");
async function open(who, lang, store = {}) {
  const c = await b.newContext({ baseURL: base, viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: true, hasTouch: true, colorScheme: "light", locale: lang === "ar" ? "ar-EG" : "en-GB", timezoneId: "Africa/Cairo", geolocation: here, permissions: ["geolocation"] });
  await c.addCookies(who.cookies); await c.addInitScript(([lang, store]) => { localStorage.setItem("daffa.prefs", JSON.stringify({ lang, theme: "light", onboarded: true, locationExplained: true })); for (const [k, v] of Object.entries(store)) localStorage.setItem(k, JSON.stringify(v)); }, [lang, store]);
  return c.newPage();
}
const go = async (p, url, ms = 5000) => { await p.goto(url, { waitUntil: "load" }); await p.waitForFunction(() => document.querySelector("#root")?.textContent && !document.querySelector("[role=progressbar]"), null, { timeout: 60_000 }); await p.waitForTimeout(ms); };
async function shot(p, lang, name) {
  if (set !== "captures" && !STORE.includes(name)) return; const n = set === "captures" ? name : `${STORE.indexOf(name) + 1}-${name}`, dir = path.join(import.meta.dirname, folder, lang); mkdirSync(dir, { recursive: true });
  await sharp(await p.screenshot()).flatten({ background: "#fff" }).png({ compressionLevel: 9 }).toFile(path.join(dir, `${n}.png`)); log(lang, n);
}
/** A driver whose phone goes quiet is taken off shift, so say it again before anything that needs one. */
const onShift = () => driver.post("/driver/shift", { online: true, lat: here.latitude, lng: here.longitude });
/** An open offer lasts seconds, so make one, and keep the demo driver first in line by being nearest. */
async function offer(ar) {
  let [cur, addr] = [await driver.get("/driver/offer"), (await merchant.get("/addresses"))[0]]; if (cur) return cur;
  const t = { pickupAddressId: addr.id, recipientName: ar ? "نورهان سمير" : "Nourhan Samir", recipientPhone: "01012345678", cityId: addr.cityId, addressLine: ar ? "12 شارع البطل أحمد عبد العزيز" : "12 El Batal Ahmed St, Mohandessin", lat: 30.0561, lng: 31.2009, contents: ar ? "فستان ووشاح" : "Dress and scarf", weightG: 1200, codMinor: 87500 };
  const made = await merchant.post("/orders", t);
  for (let i = 0; i < 25; i++) { await onShift(); cur = await driver.get("/driver/offer"); if (cur) return cur; if (i % 4 === 1) await dispatch.post(`/ops/orders/${made.id}/offer`).catch(() => undefined); await sleep(2000); }
  log("explain", JSON.stringify(await dispatch.get(`/ops/orders/${made.id}/explain`)).slice(0, 900)); throw new Error("no offer reached the demo driver");
}
const missed = [], step = async (what, fn) => { try { await fn(); } catch (e) { missed.push(what); log("MISSED", what, String(e.message).slice(0, 500)); } };
for (const lang of (o.l ?? "ar,en").split(",")) {
  const ar = lang === "ar";
  if (want("merchant-home")) await step(`${lang} merchant-home`, async () => { const p = await open(merchant, lang); await go(p, "/merchant"); await shot(p, lang, "merchant-home"); await p.context().close(); });
  const m = await open(merchant, lang, { "daffa.draft": { pickupAddressId: null, recipientName: ar ? "سارة منصور" : "Sara Mansour", recipientPhone: "01001234567", cityId: null, addressLine: ar ? "٨ شارع عباس العقاد، الدور الثالث" : "8 Abbas El Akkad St, 3rd floor", landmark: "", nationalAddress: "", at: [31.3372, 30.0626], contents: ar ? "حقيبة جلد" : "Leather bag", weight: "1.5", cod: "1450", service: "same_day", vehicle: "car", notes: "" } });
  if (want("new-order") || want("waybill")) await step(`${lang} new-order, waybill`, async () => { await go(m, "/merchant/new"); if (want("new-order")) await shot(m, lang, "new-order"); if (want("waybill")) { await m.getByRole("button", { name: ar ? "اطبع البوليصة" : "Print the waybill" }).click(); await m.waitForTimeout(2200); await shot(m, lang, "waybill"); } });
  if (want("wallet")) await step(`${lang} wallet`, async () => { await go(m, "/merchant/wallet"); await shot(m, lang, "wallet"); });
  if (!["tracking", "driver-home", "offer", "route", "stop", "proof", "stamp", "earnings"].some(want)) { await m.context().close(); continue; }
  await onShift(); const d = await open(driver, lang);
  if (want("offer")) await step(`${lang} offer`, async () => { const f = await offer(ar); await go(d, "/driver/offer", 3500); await shot(d, lang, "offer"); await driver.post(`/driver/offers/${f.id}`, { accept: true }); });
  if (want("driver-home")) await step(`${lang} driver-home`, async () => { await onShift(); await go(d, "/driver", 6000); await shot(d, lang, "driver-home"); });
  if (want("route")) await step(`${lang} route`, async () => { await go(d, "/driver/route", 9000); await shot(d, lang, "route"); });
  if (["tracking", "stop", "proof", "stamp"].some(want)) await step(`${lang} tracking, stop, proof, stamp`, async () => {
  const stops = (await driver.get("/driver/route")).stops, native = (s) => /[A-Za-z]/.test(s.order.recipientName) !== ar && s.order.status !== "returning", drop = stops.find((s) => native(s) && s.order.codMinor > 0) ?? stops.find((s) => s.order.status === "out_for_delivery") ?? stops.find((s) => ["picked_up", "in_transit", "assigned"].includes(s.order.status));
  if (drop) {
    let id = drop.order.id, s = drop.order.status; for (const to of ["picked_up", "in_transit", "out_for_delivery"].slice(["assigned", "picked_up", "in_transit"].indexOf(s) < 0 ? 3 : ["assigned", "picked_up", "in_transit"].indexOf(s))) await driver.post(`/orders/${id}/move`, { to });
    if (want("tracking")) { await onShift(); await go(m, `/order/${id}`, 8000); await shot(m, lang, "tracking"); }
    if (want("stop")) { await go(d, `/driver/stop/${id}`, 6000); await shot(d, lang, "stop"); }
    if (want("proof") || want("stamp")) {
      await go(d, `/driver/proof/${id}`); const box = d.getByRole("checkbox"); if (await box.count()) await box.click(); await d.getByRole("tab", { name: ar ? "توقيع" : "Signature" }).click(); await d.waitForTimeout(500);
      const pad = await d.getByLabel(ar ? /مساحة توقيع/ : /signature area/i).boundingBox(), P = [[.18, .62], [.25, .3], [.3, .66], [.36, .4], [.42, .62], [.5, .36], [.55, .6], [.66, .44], [.8, .52]]; await d.mouse.move(pad.x + pad.width * P[0][0], pad.y + pad.height * P[0][1]); await d.mouse.down(); for (const [x, y] of P.slice(1)) await d.mouse.move(pad.x + pad.width * x, pad.y + pad.height * y, { steps: 6 }); await d.mouse.up(); await d.waitForTimeout(500);
      if (want("proof")) await shot(d, lang, "proof"); if (want("stamp")) { await d.getByRole("button", { name: ar ? "اختم التسليم" : "Stamp it delivered" }).click(); await d.waitForTimeout(3500); await shot(d, lang, "stamp"); }
    }
  } else throw new Error("no stop to deliver");
  });
  if (want("earnings")) await step(`${lang} earnings`, async () => { await go(d, "/driver/earnings"); await shot(d, lang, "earnings"); });
  await m.context().close(); await d.context().close();
}
await b.close();
if (missed.length) { console.error(`Missed: ${missed.join("; ")}`); process.exit(1); }
