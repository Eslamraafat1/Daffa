/** Makes every picture size the pages ask for, before dev and build. Plain files need no image service, so pictures work the same on every host and use up no quota. */
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs"; import sharp from "sharp"; import WIDTHS from "../src/config/image-widths.json" with { type: "json" }; // shared with next.config.ts
const src = "public/images", out = `${src}/sized`; mkdirSync(out, { recursive: true }); let n = 0;
await Promise.all(readdirSync(src).filter((f) => f.endsWith(".webp")).map(async (f) => { for (const w of WIDTHS) { const to = `${out}/${f.slice(0, -5)}-${w}.webp`; if (existsSync(to) && statSync(to).mtimeMs > statSync(`${src}/${f}`).mtimeMs) continue; await sharp(`${src}/${f}`).resize({ width: w, withoutEnlargement: true }).webp({ quality: 66, effort: 5 }).toFile(to); n++; } }));
console.log(n ? `Pictures: ${n} sizes made` : "Pictures: all sizes ready");
