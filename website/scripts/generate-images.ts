/**
 * npm run images [-- name …]   Generates every image in image-manifest.ts.
 * With OPENAI_API_KEY, GEMINI_API_KEY, FAL_KEY or REPLICATE_API_TOKEN it calls that provider (models overridable by env).
 * Without a key it renders our own Three.js scenes in headless Chrome. Both paths export AVIF, WebP and blur placeholders.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { build } from "esbuild"; import { chromium } from "@playwright/test"; import sharp from "sharp";
import { MANIFEST, type Entry } from "./image-manifest";
const env = process.env, out = "public/images", b64 = (s: string) => Buffer.from(s, "base64"), only = process.argv.slice(2);
const post = async (url: string, headers: Record<string, string>, body: unknown) => { const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }); if (!r.ok) throw new Error(`${new URL(url).host} ${r.status}: ${(await r.text()).slice(0, 300)}`); return (await r.json()) as never; }, grab = async (u: string) => Buffer.from(await (await fetch(u)).arrayBuffer());
type Gen = (e: Entry, dark: boolean) => Promise<Buffer>; const P = (e: Entry, d: boolean) => (d ? `${e.prompt} Night version: deep navy scene, routes glowing like traced ink.` : e.prompt), ratio = (e: Entry) => (e.h > e.w ? "9:16" : e.w / e.h > 1.5 ? "16:9" : "4:3");
function provider(): Gen | null {
  if (env.OPENAI_API_KEY) return async (e, d) => b64((await post("https://api.openai.com/v1/images/generations", { authorization: `Bearer ${env.OPENAI_API_KEY}` }, { model: env.OPENAI_IMAGE_MODEL ?? "gpt-image-1", prompt: P(e, d), size: e.h > e.w ? "1024x1536" : "1536x1024", quality: "high" }) as { data: { b64_json: string }[] }).data[0]!.b64_json);
  if (env.GEMINI_API_KEY) return async (e, d) => b64((await post(`https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_IMAGE_MODEL ?? "gemini-2.5-flash-image"}:generateContent`, { "x-goog-api-key": env.GEMINI_API_KEY! }, { contents: [{ parts: [{ text: P(e, d) }] }], generationConfig: { responseModalities: ["IMAGE"], imageConfig: { aspectRatio: ratio(e) } } }) as { candidates: { content: { parts: { inlineData?: { data: string } }[] } }[] }).candidates[0]!.content.parts.find((p) => p.inlineData)!.inlineData!.data);
  if (env.FAL_KEY) return async (e, d) => grab((await post(`https://fal.run/${env.FAL_IMAGE_MODEL ?? "fal-ai/flux-pro/v1.1"}`, { authorization: `Key ${env.FAL_KEY}` }, { prompt: P(e, d), image_size: { width: Math.min(1440, e.w), height: Math.min(1440, e.h) } }) as { images: { url: string }[] }).images[0]!.url);
  if (env.REPLICATE_API_TOKEN) return async (e, d) => { const r = await post(`https://api.replicate.com/v1/models/${env.REPLICATE_IMAGE_MODEL ?? "black-forest-labs/flux-1.1-pro"}/predictions`, { authorization: `Bearer ${env.REPLICATE_API_TOKEN}`, prefer: "wait" }, { input: { prompt: P(e, d), aspect_ratio: ratio(e), output_format: "png" } }) as { output: string | string[] }; return grab(Array.isArray(r.output) ? r.output[0]! : r.output); };
  return null;
}
(async () => {
  mkdirSync(out, { recursive: true }); const list = MANIFEST.filter((e) => !only.length || only.includes(e.file)), api = provider(), idx = "src/content/images.json"; let close = async () => {}, gen: Gen;
  if (api) gen = api; else {
    const js = (await build({ entryPoints: ["scripts/render-page.ts"], bundle: true, write: false, format: "iife", minify: true, target: "es2022" })).outputFiles[0]!.text, b = await chromium.launch({ channel: "chrome", args: ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"] }), g = await b.newPage(); await g.setContent("<canvas></canvas>"); await g.addScriptTag({ content: js }); close = () => b.close();
    gen = async (e, d) => b64((await g.evaluate(([n, t, w, h]) => (window as unknown as { draw: (...a: unknown[]) => string }).draw(n, t, w, h), [e.scene, d ? "dark" : "light", e.w, e.h] as const)).split(",")[1]!);
  }
  const meta: Record<string, object> = existsSync(idx) ? JSON.parse(readFileSync(idx, "utf8")) : {}, noise = await sharp({ create: { width: 512, height: 512, channels: 3, noise: { type: "gaussian", mean: 128, sigma: 7 } } as never }).png().toBuffer(); let next = Promise.resolve();
  for (const e of list) for (const d of e.dark ? [false, true] : [false]) {
    const raw = await gen(e, d), name = `${e.file}${d ? "-dark" : ""}`; await next;
    next = (async () => { const src = await sharp(await sharp(raw).resize(e.w, e.h, { fit: "cover", kernel: "lanczos3" }).toBuffer()).composite([{ input: noise, tile: true, blend: "soft-light" }]).removeAlpha().png({ compressionLevel: 1 }).toBuffer();
      const [, , blur] = await Promise.all([sharp(src).avif({ quality: 58, effort: 3 }).toFile(`${out}/${name}.avif`), sharp(src).webp({ quality: 82 }).toFile(`${out}/${name}.webp`), sharp(src).resize(16).webp({ quality: 40 }).toBuffer()]); meta[name] = { src: `/images/${name}.webp`, w: e.w, h: e.h, blur: `data:image/webp;base64,${blur.toString("base64")}`, ar: e.ar, en: e.en }; })();
  }
  await next; await close(); writeFileSync(idx, `${JSON.stringify(Object.fromEntries(Object.entries(meta).sort()), null, 1)}\n`); console.log(`${list.length} entries, ${Object.keys(meta).length} files, ${api ? "provider API" : "own Three.js render"}`);
})().catch((e) => { console.error(e); process.exit(1); });
