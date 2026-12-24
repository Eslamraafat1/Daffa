import type { MetadataRoute } from "next";
import { abs } from "@/lib/seo";
const PRIVATE = ["/api/v1/", "/api/auth/", "/ar/merchant", "/en/merchant", "/ar/ops", "/en/ops", "/ar/welcome", "/en/welcome"];
/** Tracking pages stay crawlable on purpose, so crawlers can read their noindex. */
export default function robots(): MetadataRoute.Robots { return { rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE }, { userAgent: ["GPTBot", "OAI-SearchBot", "ChatGPT-User", "ClaudeBot", "Claude-User", "Claude-SearchBot", "PerplexityBot", "Google-Extended", "Applebot-Extended"], allow: "/", disallow: PRIVATE }], sitemap: abs("/sitemap.xml") }; }
