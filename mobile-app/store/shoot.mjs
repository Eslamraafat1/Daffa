/**
 * Photographs the running app with the seeded demo data: store screenshots, and clean captures for the website.
 *   node store/shoot.mjs captures|iphone|play [--l=ar,en] [--only=offer,route]
 * It works the demo accounts for real: it creates orders, takes the driver on shift, delivers parcels and banks their cash.
 * The demo people are Arabic, so for the English set it gives them English names and puts the Arabic ones back afterwards.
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
  return { cookies, get: (u) => call("GET", u), post: (u, d = {}) => call("POST", u, d), put: (u, d) => call("PUT", u, d), patch: (u, d) => call("PATCH", u, d) };
}
const merchant = await account("merchant"), driver = await account("driver"), dispatch = await account("dispatch"), finance = await account("finance");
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
const NAMES = { driver: "Mahmoud (demo)", store: "Noul Store (demo)", place: "Warehouse", line: "El Bahr St, Cairo", by: "Noul Store" };
async function inEnglish() {
  const me = await driver.get("/me"), shop = await merchant.get("/merchant/profile"), addrs = await merchant.get("/addresses");
  const body = (a) => ({ label: a.label, contactName: a.contactName, phone: a.phone, cityId: a.cityId, line: a.line, lat: a.lat, lng: a.lng, isDefault: a.isDefault });
  const back = async () => { await driver.patch("/me", { name: me.name }); await merchant.patch("/merchant", { name: shop.name, phone: shop.phone }); for (const a of addrs) await merchant.put(`/addresses/${a.id}`, body(a)); };
  await driver.patch("/me", { name: NAMES.driver }); await merchant.patch("/merchant", { name: NAMES.store, phone: shop.phone }); for (const [i, a] of addrs.entries()) await merchant.put(`/addresses/${a.id}`, { ...body(a), label: i ? `${NAMES.place} ${i + 1}` : NAMES.place, line: NAMES.line, contactName: NAMES.by });
  return back;
}
const PATH = ["assigned", "picked_up", "in_transit", "out_for_delivery"], speaks = (s, ar) => /[A-Za-z]/.test(s.order.recipientName) !== ar, open_ = (s) => PATH.includes(s.order.status);
const advance = async ({ order: x }) => { for (const to of PATH.slice(PATH.indexOf(x.status) + 1)) await driver.post(`/orders/${x.id}/move`, { to }); };
const ORDERS = { ar: [["ياسمين عادل", "5 شارع مصدق، الدقي", 30.0402, 31.2101, "عطر", 62000], ["كريم حسني", "18 شارع شريف، وسط البلد", 30.0481, 31.2402, "حذاء رياضي", 134000]], en: [["Yasmin Adel", "5 Mosaddak St, Dokki", 30.0402, 31.2101, "Perfume", 62000], ["Karim Hosny", "18 Sherif St, Downtown", 30.0481, 31.2402, "Running shoes", 134000]] };
/** Finishes the parcels whose names are in the other language, banks the cash, then puts two readable ones on the route. */
async function stage(ar) {
  await onShift(); const addr = (await merchant.get("/addresses"))[0]; let made = false;
  for (let i = 0; i < 45; i++) {
    await onShift(); const cur = await driver.get("/driver/offer"); if (cur) await driver.post(`/driver/offers/${cur.id}`, { accept: true }).catch(() => undefined);
    const stops = (await driver.get("/driver/route")).stops.filter(open_), other = stops.filter((s) => !speaks(s, ar));
    for (const s of new Map(other.map((s) => [s.order.id, s])).values()) { await advance(s); await driver.post(`/orders/${s.order.id}/move`, { to: "delivered", recipientName: s.order.recipientName, proof: { type: "signature", svgPath: "M58 99L80 48L96 106L115 64L134 99L160 58L176 96L211 70L256 83" }, ...(s.order.codMinor ? { cashCollectedMinor: s.order.codMinor } : {}) }); }
    if (!made) { made = true; const { name } = await driver.get("/me"), mine = (await finance.get("/ops/cod")).find((x) => x.driver === name); if (mine) await finance.post("/ops/cod/deposit", { driverId: mine.driverId, collectionIds: mine.collections.map((x) => x.id), countedMinor: mine.heldMinor }); for (const [recipientName, addressLine, lat, lng, contents, codMinor] of ORDERS[ar ? "ar" : "en"]) await merchant.post("/orders", { pickupAddressId: addr.id, recipientName, recipientPhone: "01012345678", cityId: addr.cityId, addressLine, lat, lng, contents, weightG: 900, codMinor }); }
    else if (!other.length && new Set(stops.map((s) => s.order.id)).size >= 2) return;
    await sleep(2000);
  }
  throw new Error("the demo driver did not get two readable parcels");
}
const fresh = (x) => new Date(x.expiresAt).getTime() - Date.now() > 24_000;
/** Takes every waiting offer, so none opens over the screen being photographed. */
async function quiet() { for (let i = 0, calm = 0; i < 20 && calm < 3; i++) { await onShift(); const x = await driver.get("/driver/offer"); if (x) { calm = 0; await driver.post(`/driver/offers/${x.id}`, { accept: true }).catch(() => undefined); } else calm++; await sleep(1500); } }
/** An open offer lasts seconds, so make one, and keep the demo driver first in line by being nearest. */
async function offer(ar) {
  await quiet(); let cur; const addr = (await merchant.get("/addresses"))[0];
  const t = { pickupAddressId: addr.id, recipientName: ar ? "نورهان سمير" : "Nourhan Samir", recipientPhone: "01012345678", cityId: addr.cityId, addressLine: ar ? "12 شارع البطل أحمد عبد العزيز" : "12 El Batal Ahmed St, Mohandessin", lat: 30.0561, lng: 31.2009, contents: ar ? "فستان ووشاح" : "Dress and scarf", weightG: 1200, codMinor: 87500 };
  const made = await merchant.post("/orders", t);
  for (let i = 0; i < 25; i++) { await onShift(); cur = await driver.get("/driver/offer"); if (cur && fresh(cur)) return cur; if (i % 4 === 1) await dispatch.post(`/ops/orders/${made.id}/offer`).catch(() => undefined); await sleep(2000); }
  log("explain", JSON.stringify(await dispatch.get(`/ops/orders/${made.id}/explain`)).slice(0, 900)); throw new Error("no offer reached the demo driver");
}
const missed = [], step = async (what, fn) => { try { await fn(); } catch (e) { missed.push(what); log("MISSED", what, String(e.message).slice(0, 500)); } };
let restore; try { for (const lang of (o.l ?? "ar,en").split(",")) {
  const ar = lang === "ar"; if (!ar) restore = await inEnglish(); await step(`${lang} demo parcels`, () => stage(ar));
  if (want("merchant-home")) await step(`${lang} merchant-home`, async () => { const p = await open(merchant, lang); await go(p, "/merchant"); await shot(p, lang, "merchant-home"); await p.context().close(); });
  const m = await open(merchant, lang, { "daffa.draft": { pickupAddressId: null, recipientName: ar ? "سارة منصور" : "Sara Mansour", recipientPhone: "01001234567", cityId: null, addressLine: ar ? "٨ شارع عباس العقاد، الدور الثالث" : "8 Abbas El Akkad St, 3rd floor", landmark: "", nationalAddress: "", at: [31.3372, 30.0626], contents: ar ? "حقيبة جلد" : "Leather bag", weight: "1.5", cod: "1450", service: "same_day", vehicle: "car", notes: "" } });
  if (want("new-order") || want("waybill")) await step(`${lang} new-order, waybill`, async () => { await go(m, "/merchant/new"); if (want("new-order")) await shot(m, lang, "new-order"); if (want("waybill")) { await m.getByRole("button", { name: ar ? "اطبع البوليصة" : "Print the waybill" }).click(); await m.waitForTimeout(2200); await shot(m, lang, "waybill"); } });
  if (want("wallet")) await step(`${lang} wallet`, async () => { await go(m, "/merchant/wallet"); await shot(m, lang, "wallet"); });
  if (!["tracking", "driver-home", "offer", "route", "stop", "proof", "stamp", "earnings"].some(want)) { await m.context().close(); continue; }
  await onShift(); const d = await open(driver, lang);
  if (want("offer")) await step(`${lang} offer`, async () => { const f = await offer(ar); await go(d, "/driver/offer", 3500); await shot(d, lang, "offer"); await driver.post(`/driver/offers/${f.id}`, { accept: true }); });
  if (want("driver-home")) await step(`${lang} driver-home`, async () => { for (let i = 0; i < 4; i++) { await quiet(); await go(d, "/driver", 6000); if (new URL(d.url()).pathname === "/driver") break; } await shot(d, lang, "driver-home"); });
  if (want("route")) await step(`${lang} route`, async () => { await go(d, "/driver/route", 9000); await shot(d, lang, "route"); });
  if (["tracking", "stop", "proof", "stamp"].some(want)) await step(`${lang} tracking, stop, proof, stamp`, async () => {
  const stops = (await driver.get("/driver/route")).stops, drop = stops.find((s) => open_(s) && speaks(s, ar) && s.order.codMinor > 0) ?? stops.find((s) => ["picked_up", "in_transit", "assigned"].includes(s.order.status));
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
} } finally { await restore?.(); await driver.post("/driver/shift", { online: false }); }
await b.close();
if (missed.length) { console.error(`Missed: ${missed.join("; ")}`); process.exit(1); }
