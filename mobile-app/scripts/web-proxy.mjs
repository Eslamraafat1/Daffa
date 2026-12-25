/**
 * Runs the web build of the app against the local website, for development and screenshots.
 * One origin for both, so the session stays an HttpOnly same-site cookie and no server setting has to be loosened.
 *   node scripts/web-proxy.mjs            app from Metro (npx expo start --web --port 8081)
 *   node scripts/web-proxy.mjs --dist     app from dist/ (npx expo export --platform web)
 */
import http from "node:http"; import { createReadStream, existsSync, statSync } from "node:fs"; import path from "node:path";
const PORT = Number(process.env.PORT ?? 8790), API = new URL(process.env.API_URL ?? "http://localhost:3000"), METRO = new URL("http://localhost:8081"), dist = process.argv.includes("--dist");
const TYPE = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".ttf": "font/ttf", ".wasm": "application/wasm" };
const pass = (req, res, to, headers = {}) => { const up = http.request({ host: to.hostname, port: to.port, path: req.url, method: req.method, headers: { ...req.headers, host: to.host, ...headers } }, (r) => { res.writeHead(r.statusCode ?? 502, r.headers); r.on("error", () => res.destroy()); r.pipe(res); }); up.on("error", () => { if (res.headersSent) res.destroy(); else res.writeHead(502).end(); }); res.on("close", () => up.destroy()); req.pipe(up); };
http.createServer((req, res) => {
  const p = decodeURIComponent(new URL(req.url, "http://x").pathname);
  if (p.startsWith("/api/")) return pass(req, res, API, req.headers.origin ? { origin: API.origin } : {});
  if (!dist) return pass(req, res, METRO);
  const f = path.join("dist", path.normalize(p)), file = existsSync(f) && statSync(f).isFile() ? f : path.join("dist", "index.html");
  res.writeHead(200, { "content-type": TYPE[path.extname(file)] ?? "application/octet-stream" }); createReadStream(file).pipe(res);
}).listen(PORT, () => console.log(`Daffa app on http://localhost:${PORT}`));
