/** Draws every app image from the one logo in website/src/components/brand/logo.tsx. Run: npm run assets */
import { Buffer } from "node:buffer"; import sharp from "sharp";
import { mkdirSync } from "node:fs";
mkdirSync("assets", { recursive: true });
const C = { carbon: "#2536D9", carbonNight: "#8E9BFF", yellow: "#FFD43B", pink: "#FFABC4", ink: "#11153A", white: "#FFFFFF", bg: "#F3F5FA", night: "#0B0E24" };
const mark = (color) => `<g fill="none" stroke="${color}"><circle cx="24" cy="24" r="14.5" stroke-width="5.5"/><path d="M14 28.5 20.5 19l6.5 10L34 19.5" stroke-width="4.6" stroke-linejoin="round" stroke-linecap="round"/></g>${[0, 60, 120, 180, 240, 300].map((a) => `<rect x="21.25" y="1" width="5.5" height="8" rx="1" fill="${color}" transform="rotate(${a} 24 24)"/>`).join("")}`;
/** The mark, centred in a size×size canvas at `scale` of its width, nudged by dy. */
const place = (size, scale, color, dy = 0) => { const s = (size * scale) / 48, o = (size - 48 * s) / 2; return `<g transform="translate(${o} ${o + dy}) scale(${s})">${mark(color)}</g>`; };
const svg = (w, h, body, bg) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${bg ? `<rect width="${w}" height="${h}" fill="${bg}"/>` : ""}${body}</svg>`);
/** Merchant and driver copies showing under Daffa's sheet, with a punched tear line. */
const copies = (y) => `<rect y="${y}" width="1024" height="${1024 - y}" fill="${C.pink}"/><rect y="${y + 74}" width="1024" height="${950 - y}" fill="${C.yellow}"/>${Array.from({ length: 13 }, (_, i) => `<circle cx="${32 + i * 80}" cy="${y}" r="17" fill="${C.pink}"/>`).join("")}`;
const png = (buf, file, opaque) => { const i = sharp(buf); return (opaque ? i.flatten({ background: C.carbon }).removeAlpha() : i).png({ compressionLevel: 9 }).toFile(`assets/${file}`); };
await Promise.all([
  png(svg(1024, 1024, copies(846) + place(1024, 0.66, C.white, -76), C.carbon), "icon.png", true),
  png(svg(1024, 1024, place(1024, 0.46, C.white)), "adaptive-foreground.png"),
  png(svg(1024, 1024, copies(800), C.carbon), "adaptive-background.png", true),
  png(svg(1024, 1024, place(1024, 0.46, "#FFFFFF")), "adaptive-monochrome.png"),
  png(svg(96, 96, place(96, 0.86, "#FFFFFF")), "notification.png"),
  png(svg(600, 600, place(600, 1, C.carbon)), "splash.png"),
  png(svg(600, 600, place(600, 1, C.carbonNight)), "splash-dark.png"),
  png(svg(96, 96, place(96, 0.96, C.carbon)), "favicon.png"),
]);
console.log("assets written");
