import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";
import WIDTHS from "./src/config/image-widths.json";

const dev = process.env.NODE_ENV !== "production";
const tiles = "https://tiles.openfreemap.org";
const csp = [
  "default-src 'self'",
  // Static pages cannot carry a per-request nonce, so inline bootstrap scripts are allowed; everything remote is not.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${dev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${tiles}`, "font-src 'self' data:",
  `connect-src 'self' ${tiles}${dev ? " ws: http://localhost:*" : ""}`, "worker-src 'self' blob:", "object-src 'none'", "base-uri 'self'", "form-action 'self'", "frame-ancestors 'none'",
  ...(dev || process.env.NEXT_PUBLIC_SITE_URL?.startsWith("http://") || !process.env.NEXT_PUBLIC_SITE_URL ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const config: NextConfig = {
  poweredByHeader: false,
  agentRules: false,
  output: process.env.BUILD_STANDALONE === "true" ? "standalone" : undefined,
  serverExternalPackages: ["@electric-sql/pglite", "pg", "bwip-js"],
  outputFileTracingIncludes: { "/**": ["./drizzle/**/*"] },
  images: { loader: "custom", loaderFile: "./src/lib/image-loader.ts", deviceSizes: WIDTHS.slice(1), imageSizes: WIDTHS.slice(0, 1) },
  async headers() {
    return [
      { source: "/:path*", headers: [
        { key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "X-Frame-Options", value: "DENY" },
        { key: "Permissions-Policy", value: "camera=(self), geolocation=(self), microphone=(), payment=(), usb=()" }, { key: "Cross-Origin-Opener-Policy", value: "same-origin" }, { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
      ] },
      { source: "/images/sized/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }] },
      { source: "/sw.js", headers: [{ key: "Cache-Control", value: "no-cache" }] },
    ];
  },
};
export default createNextIntlPlugin({ requestConfig: "./src/i18n/request.ts", experimental: { messages: { path: "./src/messages", locales: "infer", format: "json", precompile: true } } })(config);
