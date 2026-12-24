/** Icons and share images from the brand itself. Icons need nothing. Share images read titles from a running site: npm run brand -- http://localhost:3000 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { brand } from "../src/config/brand";
import { tokens } from "../src/config/tokens";
import images from "../src/content/images.json";
const base = process.argv[2] ?? "http://localhost:3000", only = process.argv[3];
const mark = (c: string, w = 48) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="${w}" height="${w}" fill="none"><circle cx="24" cy="24" r="14.5" stroke="${c}" stroke-width="5.5"/>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="21.25" y="1" width="5.5" height="8" rx="1" fill="${c}" transform="rotate(${a} 24 24)"/>`).join("")}<path d="M14 28.5 20.5 19l6.5 10L34 19.5" stroke="${c}" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
const blue = tokens.light.carbon, png = (s: string, n: number) => sharp(Buffer.from(s)).resize(n, n).png().toBuffer();
async function tile(n: number, pad: number, radius = 0) { const m = Math.round(n * (1 - pad * 2)); return sharp({ create: { width: n, height: n, channels: 4, background: blue } }).composite([{ input: await png(mark("#fff", 512), m), gravity: "centre" }, ...(radius ? [{ input: Buffer.from(`<svg width="${n}" height="${n}"><rect width="${n}" height="${n}" rx="${radius}"/></svg>`), blend: "dest-in" as const }] : [])]).png().toBuffer(); }
async function icons() {
  await writeFile("src/app/icon.svg", mark(blue).replace("<circle", `<style>@media(prefers-color-scheme:dark){[stroke]{stroke:${tokens.dark.carbon}}rect{fill:${tokens.dark.carbon}}}</style><circle`));
  await writeFile("public/icon-192.png", await tile(192, 0.16, 24)); await writeFile("public/icon-512.png", await tile(512, 0.16, 64)); await writeFile("public/icon-maskable.png", await tile(512, 0.23)); await writeFile("src/app/apple-icon.png", await tile(180, 0.17));
  const sizes = [16, 32, 48], bufs = await Promise.all(sizes.map((n) => png(mark(blue, 256), n))), head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let off = head.length;
  bufs.forEach((b, i) => { const o = 6 + i * 16; head.writeUInt8(sizes[i]!, o); head.writeUInt8(sizes[i]!, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(b.length, o + 8); head.writeUInt32LE(off, o + 12); off += b.length; }); await writeFile("src/app/favicon.ico", Buffer.concat([head, ...bufs]));
}
/** page → [share image name, artwork, colour of whoever the page speaks to] */
const C = { d: [blue, "#fff"], m: ["#FFABC4", "#11153A"], y: ["#FFD43B", "#11153A"], p: ["#F3F5FA", "#11153A"] } as const;
const slugs = ["egypt", "saudi-arabia", "united-arab-emirates", "oman", "bahrain", "kuwait", "qatar"], sv = ["same-day", "next-day", "cash-on-delivery", "scheduled-routes", "returns", "intercity-freight"];
const rows: [string, string, keyof typeof images, keyof typeof C][] = [["", "home", "hero", "d"], ["/how-it-works", "how-it-works", "blog-packing", "d"], ["/merchants", "merchants", "merchants", "m"], ["/drivers", "drivers", "drivers", "y"], ["/services", "services", "same-day", "m"], ["/coverage", "coverage", "coverage", "d"], ["/pricing", "pricing", "blog-cost", "p"], ["/platform", "platform", "platform", "d"], ["/track", "track", "track", "p"], ["/about", "about", "about-helm", "d"], ["/app", "app", "app", "y"], ["/blog", "blog", "blog-car", "p"], ["/help", "help", "lost", "d"], ["/contact", "contact", "contact", "m"], ...slugs.map((s) => [`/coverage/${s}`, `country-${s}`, s as keyof typeof images, "d"] as [string, string, keyof typeof images, keyof typeof C]), ...sv.map((s) => [`/services/${s}`, `service-${s}`, s as keyof typeof images, "m"] as [string, string, keyof typeof images, keyof typeof C])];
async function og() {
  const { POSTS } = await import("../src/content/blog"); for (const p of POSTS) rows.push([`/blog/${p.slug}`, `blog-${p.slug}`, p.image as keyof typeof images, "p"]);
  await mkdir("public/og", { recursive: true }); const b = await chromium.launch({ channel: "chrome" }), g = await b.newPage({ viewport: { width: 1200, height: 630 } }), miss: string[] = [];
  for (const l of ["ar", "en"] as const) {
    await g.goto(`${base}/${l}/privacy`, { waitUntil: "networkidle", timeout: 120000 }); await g.evaluate(() => { document.body.innerHTML = '<div id="og"></div>'; }); /* borrow the site's own self-hosted fonts */
    for (const [path, name, img, tone] of rows) {
      if (only && !name.includes(only)) continue;
      const html = await fetch(`${base}/${l}${path}`).then((r) => r.text()).catch(() => ""), t = /<meta property="og:title" content="([^"]*)"/.exec(html)?.[1]; if (!t) { miss.push(`${l}${path}`); continue; }
      const [bg, fg] = C[tone], art = (await sharp(await readFile(`public${images[img].src}`)).resize(560, 630, { fit: "cover" }).jpeg({ quality: 86 }).toBuffer()).toString("base64"), title = l === "ar" && path === "" ? brand.tagline.ar : path === "" ? brand.tagline.en : t, n = title.length, size = n < 28 ? 78 : n < 46 ? 64 : 53;
      await g.evaluate(({ bg, fg, art, title, size, l, m, name }) => { if (!document.getElementById("og")) document.body.innerHTML = '<div id="og"></div>'; document.getElementById("og")!.innerHTML = `<div dir="${l === "ar" ? "rtl" : "ltr"}" style="position:fixed;inset:0;z-index:9999;display:flex;background:${bg};color:${fg}"><div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;padding:56px 52px"><div style="display:flex;align-items:center;gap:16px;font:800 40px var(--f-display)">${m}<span>${name}</span></div><div style="font:800 ${size}px/${l === "ar" ? 1.42 : 1.06} var(--f-display);letter-spacing:${l === "ar" ? 0 : "-.035em"};text-wrap:balance">${title}</div><div style="border-top:4px dashed ${fg};width:220px"></div></div><img src="data:image/jpeg;base64,${art}" style="width:560px;height:630px;object-fit:cover"></div>`; }, { bg, fg, art, title, size, l, m: mark(fg, 58), name: brand.name[l] });
      await g.evaluate(async () => { await document.fonts.ready; await document.querySelector<HTMLImageElement>("#og img")?.decode(); }); await writeFile(`public/og/${name}-${l}.jpg`, await sharp(await g.screenshot()).jpeg({ quality: 80, mozjpeg: true }).toBuffer());
    }
  }
  await b.close(); if (miss.length) { console.error("No title found for:", miss.join(" ")); process.exitCode = 1; }
}
if (process.argv.includes("--icons")) void icons(); else void icons().then(og);
