/** Photographs the running operations dashboard for the home page container and copies the app captures. npm run capture:ui -- http://localhost:3000 */
import { existsSync } from "node:fs"; import { mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test"; import sharp from "sharp"; import { DEMO } from "../src/server/seed/data";
const base = process.argv[2] ?? "http://localhost:3000", out = "public/captures", APP = ["merchant-home", "new-order", "waybill", "wallet", "offer", "route", "proof"], OPS = { intake: "/ops/orders", sorting: "/ops/zones", dispatch: "/ops/dispatch", tracking: "/ops", settlement: "/ops/cod" };
(async () => {
  await mkdir(out, { recursive: true }); const miss: string[] = [];
  for (const l of ["ar", "en"]) for (const a of APP) { const f = `../mobile-app/store/captures/${l}/${a}.png`; if (existsSync(f)) await sharp(f).resize({ width: 640 }).webp({ quality: 80 }).toFile(`${out}/app-${a}-${l}.webp`); else miss.push(f); }
  if (!process.argv.includes("--app")) {
    const b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }), c = await b.newContext({ baseURL: base, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.25, colorScheme: "light", timezoneId: "Africa/Cairo" }), r = await c.request.post("/api/auth/sign-in/email", { data: { email: DEMO.ops[0][2], password: DEMO.password }, headers: { origin: base } }); if (!r.ok()) throw new Error(`sign in ${r.status()}`); const g = await c.newPage();
    for (const l of ["ar", "en"]) for (const [k, p] of Object.entries(OPS)) { await g.goto(`/${l}${p}`, { waitUntil: "domcontentloaded", timeout: 120_000 }); await g.waitForFunction(() => !document.querySelector(".skeleton"), null, { timeout: 40_000 }); await g.waitForTimeout(p === "/ops" || p === "/ops/zones" ? 7000 : 1200); await sharp(await g.screenshot()).resize({ width: 1440 }).webp({ quality: 82 }).toFile(`${out}/ops-${k}-${l}.webp`); }
    await b.close();
  }
  if (miss.length) { console.error("Missing app captures:\n" + miss.join("\n")); process.exit(1); } console.log("Captures ready");
})();
