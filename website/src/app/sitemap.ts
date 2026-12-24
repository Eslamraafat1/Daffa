import type { MetadataRoute } from "next";
import images from "@/content/images.json";
import { PAGES } from "@/lib/pages";
import { abs } from "@/lib/seo";
export const dynamic = "force-static";
export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap((p) => (["ar", "en"] as const).map((l) => ({ url: abs(`/${l}${p.path}`), lastModified: p.mod ?? "2026-12-24", alternates: { languages: { ar: abs(`/ar${p.path}`), en: abs(`/en${p.path}`), "x-default": abs(`/ar${p.path}`) } }, ...(p.image && p.image in images ? { images: [abs(images[p.image as keyof typeof images].src)] } : {}) })));
}
