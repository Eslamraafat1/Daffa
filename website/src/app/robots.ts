import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";
/** `$` and the closing slash matter: a bare "/ar/merchant" would also block the public "/ar/merchants". */
const PRIVATE = ["/api/v1/", "/api/auth/", ...["merchant", "ops", "welcome"].flatMap((p) => ["ar", "en"].flatMap((l) => [`/${l}/${p}/`, `/${l}/${p}$`]))];
/** Tracking pages stay crawlable on purpose, so crawlers can read their noindex. */
export default function robots(): MetadataRoute.Robots { return { rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE }, { userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"], allow: "/", disallow: PRIVATE }], sitemap: abs("/sitemap.xml") }; }
