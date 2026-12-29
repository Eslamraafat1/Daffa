# PROGRESS

Rule: tick only after running it AND looking at it. After a context reset: read BRIEF.md, this file, DECISIONS.md, then continue at the first unticked item.
Shell: `. /d/daffa-tools/env.sh` first (C: is full; caches live on D:). One heavy process at a time (8 GB RAM).

## 1 Foundation
- [x] website scaffold, tokens, fonts, brand config
- [x] logo, animated loader, favicon set, icon set, app icon layers, splash
- [x] mobile-app scaffold
- [x] contract sync script + drift check

## 2 Backend
- [x] schema + migrations (PGlite + Postgres)
- [x] seed (7 countries, account per role, refuses production)
- [x] auth: email/password, phone OTP (hashed, expiring, limited), Expo, roles
- [x] engines + unit tests: money, pricing, dispatch, routing, state machine, ledger/settlement
- [x] API: public (quote, track, leads, contact, newsletter, coverage)
- [x] API: merchant (orders, bulk, addresses, wallet, invoices, team, keys, webhooks, tickets, analytics)
- [x] API: driver (application, docs, shift, location, offers, stops, scan, proof, cash, earnings)
- [x] API: ops (board, dispatch, drivers, merchants, pricing, zones, COD, payouts, ledger, tickets, leads, testimonials, users, audit)
- [x] SSE + polling fallback, LISTEN/NOTIFY
- [x] OpenAPI /api/docs
- [x] adapters: SMS, WhatsApp, email, push, storage, payments (Paymob, Tap), routing, images (written and used through local drivers; never run against the live services)
- [x] integration tests: tenant isolation, roles, double accept, idempotency, OTP limits

## 3 Lifecycle end to end (order > dispatch > driver > delivered > settlement)
- [x] e2e script over the real API

## 4 Imagery
- [x] 30+ rendered scenes, AVIF/WebP, blur, manifest, each viewed

## 5 Marketing home
- [x] shell: nav route-map menu, Ctrl+K, theme sheet, language, cursor, cookie, toasts, sound, WhatsApp, motion toggle, footer belt
- [x] shipment stub
- [x] 1 hero  - [x] 2 mess  - [x] 3 printer  - [x] 4 copies  - [x] 5 road
- [x] 6 dispatcher game  - [x] 7 price  - [x] 8 globe  - [x] 9 services  - [x] 10 container
- [x] 11 app phone  - [x] 12 cash  - [x] 13 headlights  - [x] 14 FAQ  - [x] 15 finale
- [x] critique pass 1  - [x] critique pass 2

## 6 Inner pages
- [x] how-it-works - [x] merchants - [x] drivers - [x] services + 6 - [x] coverage + 7 - [x] pricing
- [x] platform - [x] track - [x] about - [x] blog 8x2 - [x] help - [x] contact - [x] app
- [x] privacy, terms, shipping-policy, delete-account - [x] 404, error, offline

### Inner pages, second design round
- [x] a 3D scroll film of its own on about, six services, pricing, merchants, drivers, how-it-works and seven countries; a living scene on track, platform and contact
- [x] "Why this driver" on the platform page runs the real ranking engine - [x] waybill answers, road banners, flap tables, file cards

## 7 Portals
- [x] auth screens
- [x] merchant: overview, new, bulk, orders, detail, waybill, addresses, wallet, invoices, returns, analytics, team, api, support, settings
- [x] ops: control room, dispatch board, orders, applications, drivers, merchants, pricing, zones, COD, payouts, ledger, analytics, tickets, leads, testimonials, users, audit, settings
- [x] npm run simulate

## 8 Mobile
- [x] shared: splash, onboarding, auth, tracking, inbox, support, profile, deletion
- [x] merchant mode - [x] driver mode - [x] offline queue - [x] location shift
- [x] store folder - [x] doctor, tsc, tests, export, Android prebuild (no iOS prebuild, no native build, never run on a phone)

## 9 SEO, GEO, speed, a11y, security
- [x] metadata, hreflang, sitemap, robots, JSON-LD, OG, llms.txt, markdown
- [ ] Lighthouse gates: accessibility, best practices, SEO, CLS, LCP and script size pass; performance reaches 90 in 14 of 16 runs, blocking time stays under 200 ms in 9 of 16 (numbers in HANDOVER.md, section 11)
- [x] scroll about 60 fps on desktop (median 16.7 ms, also at 4x slowdown) - [x] axe - [x] links - [x] 360px overflow - [x] headers/CSP

## 10 Finish
- [x] Docker files written (never run: no Docker on this computer) - [x] HANDOVER.md - [x] fresh clone test
