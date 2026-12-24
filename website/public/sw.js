/* Daffa service worker: pages from the network, a saved copy when offline. Private areas and the API are never stored. */
const V = "daffa-v1", SHELL = ["/ar/offline", "/en/offline"];
const PRIVATE = /^\/(api|ar\/(merchant|ops|welcome|track\/)|en\/(merchant|ops|welcome|track\/))/;
self.addEventListener("install", (e) => e.waitUntil(caches.open(V).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener("activate", (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith("daffa-") && x !== V).map((x) => caches.delete(x)))).then(() => self.clients.claim())));
const keep = (req, res) => { if (res.ok && res.type === "basic") { const c = res.clone(); caches.open(V).then((s) => s.put(req, c)); } return res; };
self.addEventListener("fetch", (e) => {
  const r = e.request, u = new URL(r.url); if (r.method !== "GET" || u.origin !== location.origin) return;
  if (r.mode === "navigate") { const off = () => caches.match(u.pathname.startsWith("/en") ? "/en/offline" : "/ar/offline"); if (PRIVATE.test(u.pathname)) return e.respondWith(fetch(r).catch(off)); return e.respondWith(fetch(r).then((x) => keep(r, x)).catch(async () => (await caches.match(r)) ?? off())); }
  if (u.pathname.startsWith("/_next/static/")) return e.respondWith(caches.match(r).then((h) => h ?? fetch(r).then((x) => keep(r, x))));
});
