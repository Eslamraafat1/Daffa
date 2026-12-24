import type { MetadataRoute } from "next";
import { brand } from "@/config/brand";
import { tokens } from "@/config/tokens";
export default function manifest(): MetadataRoute.Manifest { return { id: "/", name: `${brand.name.ar} ${brand.name.en}`, short_name: brand.name.ar, description: brand.description.ar, lang: "ar", dir: "rtl", start_url: "/ar?source=pwa", scope: "/", display: "standalone", background_color: tokens.light.bg, theme_color: tokens.light.carbon, icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }, { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }], shortcuts: [{ name: "تتبّع شحنة", url: "/ar/track" }, { name: "احسب السعر", url: "/ar/pricing" }] }; }
