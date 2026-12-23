# PROGRESS

Rule: tick only after running it AND looking at it. After a context reset: read BRIEF.md, this file, DECISIONS.md, then continue at the first unticked item.
Shell: `. /d/daffa-tools/env.sh` first (C: is full; caches live on D:). One heavy process at a time (8 GB RAM).

## 1 Foundation
- [ ] website scaffold, tokens, fonts, brand config
- [ ] logo, animated loader, favicon set, icon set, app icon layers, splash
- [ ] mobile-app scaffold
- [ ] contract sync script + drift check

## 2 Backend
- [ ] schema + migrations (PGlite + Postgres)
- [ ] seed (7 countries, account per role, refuses production)
- [ ] auth: email/password, phone OTP (hashed, expiring, limited), Expo, roles
- [ ] engines + unit tests: money, pricing, dispatch, routing, state machine, ledger/settlement
- [ ] API: public (quote, track, leads, contact, newsletter, coverage)
- [ ] API: merchant (orders, bulk, addresses, wallet, invoices, team, keys, webhooks, tickets, analytics)
- [ ] API: driver (application, docs, shift, location, offers, stops, scan, proof, cash, earnings)
- [ ] API: ops (board, dispatch, drivers, merchants, pricing, zones, COD, payouts, ledger, tickets, leads, testimonials, users, audit)
- [ ] SSE + polling fallback, LISTEN/NOTIFY
- [ ] OpenAPI /api/docs
- [ ] adapters: SMS, WhatsApp, email, push, storage, payments (Paymob, Tap), routing, images
- [ ] integration tests: tenant isolation, roles, double accept, idempotency, OTP limits

## 3 Lifecycle end to end (order > dispatch > driver > delivered > settlement)
- [ ] e2e script over the real API

## 4 Imagery
- [ ] 30+ rendered scenes, AVIF/WebP, blur, manifest, each viewed

## 5 Marketing home
- [ ] shell: nav route-map menu, Ctrl+K, theme sheet, language, cursor, cookie, toasts, sound, WhatsApp, motion toggle, footer belt
- [ ] shipment stub
- [ ] 1 hero  - [ ] 2 mess  - [ ] 3 printer  - [ ] 4 copies  - [ ] 5 road
- [ ] 6 dispatcher game  - [ ] 7 price  - [ ] 8 globe  - [ ] 9 services  - [ ] 10 container
- [ ] 11 app phone  - [ ] 12 cash  - [ ] 13 headlights  - [ ] 14 FAQ  - [ ] 15 finale
- [ ] critique pass 1  - [ ] critique pass 2

## 6 Inner pages
- [ ] how-it-works - [ ] merchants - [ ] drivers - [ ] services + 6 - [ ] coverage + 7 - [ ] pricing
- [ ] platform - [ ] track - [ ] about - [ ] blog 8x2 - [ ] help - [ ] contact - [ ] app
- [ ] privacy, terms, shipping-policy, delete-account - [ ] 404, error, offline

## 7 Portals
- [ ] auth screens
- [ ] merchant: overview, new, bulk, orders, detail, waybill, addresses, wallet, invoices, returns, analytics, team, api, support, settings
- [ ] ops: control room, dispatch board, orders, applications, drivers, merchants, pricing, zones, COD, payouts, ledger, analytics, tickets, leads, testimonials, users, audit, settings
- [ ] npm run simulate

## 8 Mobile
- [ ] shared: splash, onboarding, auth, tracking, inbox, support, profile, deletion
- [ ] merchant mode - [ ] driver mode - [ ] offline queue - [ ] location shift
- [ ] store folder - [ ] doctor, tsc, tests, export, prebuild

## 9 SEO, GEO, speed, a11y, security
- [ ] metadata, hreflang, sitemap, robots, JSON-LD, OG, llms.txt, markdown
- [ ] Lighthouse gates (real numbers) - [ ] axe - [ ] links - [ ] 360px overflow - [ ] headers/CSP

## 10 Finish
- [ ] Docker files - [ ] HANDOVER.md - [ ] fresh clone test
