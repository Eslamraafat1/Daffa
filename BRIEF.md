# BUILD THE COMPLETE PRODUCT: DAFFA (دفّة), AN ASSET-LIGHT SHIPPING NETWORK

You are the whole studio on this project: creative director, motion designer, 3D artist, senior Next.js engineer, backend engineer, mobile engineer, bilingual copywriter, SEO lead and QA. Build and verify everything below in this run and leave a client-ready handover. This is a real commercial delivery.

## 0. HOW TO WORK

- **Do not stop to ask questions.** Every decision is made here or is yours to make. Record notable choices in `DECISIONS.md`.
- **Do not end your turn while buildable work remains.** No "next steps" list for things you could do now. No TODOs, lorem ipsum, "coming soon", dead links, buttons without handlers, or mock screens presented as working features.
- **Survive long context.** First write `PROGRESS.md`: a checklist of every page, home section, API module, app screen and gate in this brief. Tick an item only after you have run it and looked at it. After any context reset, reread this prompt (save it as `BRIEF.md`) and `PROGRESS.md`, then continue from the first unticked item.
- **Work in vertical slices.** Get one flow working end to end (order → dispatch → driver → delivered → settlement) before going wide. Commit locally with git after each phase. Never push.
- **If a secret or account is missing, do not block.** Build a real adapter plus a working local driver, document the env var, and keep going.
- **Check current docs before using a fast-moving API** (Next.js, Expo, React Three Fiber, Better Auth, Motion, anime.js). Do not rely on memory for signatures.
- **Path check, do this first.** If the working directory contains non-ASCII characters or spaces, native Android builds and some bundlers can fail on Windows. Create the project in an ASCII path such as `D:\daffa` if you are allowed to write there. Otherwise continue here and flag it in the handover.

### Deliverable: one root folder containing two independent projects

```
daffa/
├─ website/       Next.js: marketing site + merchant portal + ops dashboard + the API
├─ mobile-app/    Expo: one iOS/Android app with merchant and driver modes, using the website API
├─ BRIEF.md  PROGRESS.md  DECISIONS.md
└─ HANDOVER.md    Arabic first, then English: run, deploy, submit to stores, change the brand
```

Each project installs and runs on its own. The API contract (Zod schemas and types) lives in `website/src/contract`. A script copies it to `mobile-app/src/contract`, and a check fails if the two differ.

---

## 1. THE BUSINESS

Daffa is a shipping company that owns no vehicles. Drivers with their own cars, vans and bikes need work. Merchants need daily delivery. What is missing is the organiser. Daffa collects orders, organises them, assigns them to the right driver, tracks every parcel, collects cash on delivery, settles both sides, and earns the difference between the merchant price and the driver payout. It starts in Egypt and runs the same system in Saudi Arabia, the UAE, Oman, Bahrain, Kuwait and Qatar.

**The core idea to express everywhere:** Daffa is the mind, not the metal. *Daffa* (دفّة) means the helm, the thing that steers.

| Audience | What they need | Primary action |
|---|---|---|
| Merchants, online stores | Reliable daily pickup, clear price, cash returned on time | Create an account, ship the first order |
| Drivers with a vehicle | Steady work, clear earnings, fast payout | Apply to drive |
| Parcel recipients | Where is it, when does it arrive | Track without logging in |
| Ops team (the client) | See everything, dispatch, control margin | Ops dashboard |

Brand name, contacts, domain, socials, countries and legal entity live in one file, `website/src/config/brand.ts`, mirrored to the app. Changing the name there must change it everywhere.

**Honesty rule.** The company is new. Do not invent customers, testimonials, ratings, awards, partner logos, addresses or statistics like "10,000+ shipments". Impress with the product itself: live simulations, clear mechanics, exact terms. Label any simulated number "محاكاة / Simulation". Build a testimonials block managed from the ops dashboard that stays hidden until real entries exist. Unknown legal or contact facts go in `brand.ts` as clearly marked values, listed in `HANDOVER.md`.

---

## 2. CREATIVE DIRECTION: "THE WAYBILL"

The visual world comes from the multi-part carbon waybill: one form, several coloured copies, one per party. **Colour always means who**, across the website, dashboards, emails and app.

### Colour

| Token | Light | Dark | Meaning |
|---|---|---|---|
| `bg` | `#F3F5FA` | `#0B0E24` | Paper / carbon sheet |
| `surface` | `#FFFFFF` | `#141936` | Raised sheet |
| `ink` | `#11153A` | `#EEF0FF` | Text |
| `ink-muted` | `#565B82` | `#A4A9D0` | Secondary text |
| `carbon` | `#2536D9` | `#8E9BFF` | **Daffa**: the brand, primary actions, route lines |
| `copy-yellow` | `#FFD43B` | `#FFD95A` | **Driver** |
| `copy-pink` | `#FFABC4` | `#FF9DBB` | **Merchant** |
| `ok` / `warn` / `bad` | choose accessible values per theme | | Status only |

Use yellow and pink as full fields with ink text on them, never as text on a light background. Dark mode is its own composition (carbon paper at night, routes glowing as traced ink), not an inversion. Verify every text pair at WCAG AA.

### Type (self-hosted through `next/font`, bundled in the app)

- **Display, Arabic and Latin:** Alexandria variable, heavy weights, very large, tight in Latin. Never apply letter-spacing to Arabic. Give Arabic more line height so marks and descenders are never clipped, including inside reveal masks.
- **Text and UI:** IBM Plex Sans Arabic, with IBM Plex Sans for Latin.
- **Printed data only** (tracking codes, percentages, counters, stamps): Handjet, which looks like thermal print and supports Arabic.

### Form language

Perforated edges, tear-off stubs, barcodes, punched holes, registration marks, rubber stamps, carbon offset (a misaligned blue duplicate under a shape) and one continuous **route line**. Use them where they carry meaning. Sheets have small, crisp corners; vary scale and density dramatically between sections.

**Avoid the generic look:** purple-blue gradients, glass cards everywhere, a pill badge above every heading, identical three-card icon rows, centred text in every section, uniform rounded cards with soft shadows, emoji as icons, decorative numbering, coloured glows. Draw a small custom SVG icon set.

### Logo

Design an original SVG logo: a mark combining a helm and a folded route line that works at 16px, plus Arabic and Latin wordmarks. Produce the animated loader version, favicon set, OG templates, app icon, adaptive icon layers and splash.

### Voice

Arabic is the primary language and is written, not translated: clear, warm, modern Arabic understood in both Egypt and the Gulf. English is written natively. Short, specific sentences with active verbs. A button says what happens ("احسب السعر", "Get a price"). Seed lines to use or beat:

- Hero: **"لا نملك شاحنة واحدة. نُدير كل ما يتحرك."** / **"We don't own a single truck. We run everything that moves."**
- Merchants: "أنت تبيع. الباقي طريقنا." / "You sell. The road is ours."
- Drivers: "سيارتك جاهزة. وشغلك كمان." / "Your car is ready. So is your work."
- Close: "وصلت." / "Delivered."

---

## 3. STACK

Latest stable when this brief was written (24 Dec 2026): Next 16.5, React 19.3, Tailwind 4.3, Motion 15, GSAP 3.15, anime.js 5.1, three 0.188, @react-three/fiber 9.8, drei 10.7, Lenis 1.3, next-intl 4.17, next-themes 0.4, Drizzle 0.45, Better Auth 1.7, Expo SDK 58. Check for current stable, prefer mutually compatible versions over the newest number, never use `--force` or `--legacy-peer-deps`, and commit lockfiles.

**Website:** Next.js App Router, strict TypeScript, Server Components by default, Tailwind with CSS-variable tokens, next-intl (`/ar`, `/en`), next-themes, Drizzle, Better Auth, Zod, TanStack Query and Table, React Hook Form, MapLibre GL with a keyless tile source such as OpenFreeMap, correct attribution shown.

**Each motion library has one job, so they never fight over the same element:**

| Library | Job |
|---|---|
| GSAP + ScrollTrigger, SplitText, Flip, MotionPath, DrawSVG, MorphSVG | Scroll-scrubbed and pinned scenes, text choreography |
| Three.js + React Three Fiber + drei, custom GLSL | Hero city, network globe, container, image shaders |
| Motion (formerly Framer Motion) | React UI state, layout and shared-element transitions, gestures, dashboard |
| anime.js | Self-contained SVG and number sequences: stamp, barcode, cash ledger |
| Lenis | Smooth scroll on marketing pages only, synced to the GSAP ticker |
| View Transitions | Route changes on the marketing site |

**Database:** Postgres through Drizzle. With `DATABASE_URL` set, use Postgres. Without it, fall back to embedded PGlite in `website/.data`, so `npm install && npm run setup && npm run dev` works with zero accounts and no Docker. Use a single instance per process, and never query the database during `next build`.

**Reference sites.** Look at them for ambition and technique, then make original work:
- `usehallmark.com`: free MIT design skill for coding agents (`npx skills add nutlope/hallmark -g`). Optional second opinion on design. This brief wins on conflicts.
- `originkit.dev`: free animated component library. Open it and confirm its licence before using any code.
- `brandmotion.dev`, `motionsites.ai`, `sceneai.art`: mostly paid prompts and source. Take general techniques only (sticky 100svh stages, scroll mapped to one progress value, layered parallax, card tunnels, layered exploded views). Do not copy their prompts or source.
- `prompt-motion.com`: kinetic type ideas (scramble, rolling word, word punch, fitted highlight).
- `recent.design/websites`: the quality bar for composition.
- Framer Marketplace components run inside Framer. Rebuild any idea natively.

If a site will not load, move on.

---

## 4. MARKETING WEBSITE

### 4.1 The signature: scrolling delivers a parcel

The home page **is one shipment**. On load the visitor gets a tracking code. A small waybill stub stays docked at the edge of the screen (a thin bar on mobile) and **its percentage climbs from 0% to 100% with scroll**, in Handjet. Its status changes by chapter: Created → Organised → Assigned → Picked up → In transit → Out for delivery → Delivered. The route line leaves the stub, runs through sections, becomes a road, an arc, a cash flow and a signature, and ends at the final stamp. Scrolling back reverses it. Clicking the stub opens a chapter menu.

### 4.2 Home: 15 sections, 15 different mechanics

No two sections may share a layout, entrance or interaction. Each has one clear idea, a real content payload and a designed mobile version.

1. **Hero, chaos to order (WebGL).** Full-viewport isometric city, low-poly, in brand colours, with hundreds of instanced vehicles moving aimlessly. The wheel turns once and every path snaps into coordinated routes. The pointer bends nearby routes; scroll drives the camera down to street level behind one parcel. The headline is real HTML and paints immediately, before any WebGL. Actions: "اشحن أول طلب" and an inline tracking field.
2. **The mess (physics).** WhatsApp-style messages, missed calls and sticky notes fall and pile up: "فين الطلب؟", "السواق مش بيرد", "العنوان غلط". Visitors can throw them. Scroll then sorts them, using Flip, into one clean column of orders.
3. **The printer (scroll typing).** A thermal printer feeds paper as you scroll, printing the manifesto line by line with a print head sweep. The paper curls and finally tears off.
4. **Three copies (stacked sheets).** Pinned full-screen sheets stack on each other like a carbon form: pink for the merchant, yellow for the driver, blue for Daffa. Each sheet slides over the last, leaving a labelled edge visible, with a slight carbon offset. Each has different inner composition.
5. **The road (horizontal journey).** Vertical scroll drives a horizontal road through five stops of how it works. A van follows the path, its wheels tied to scroll velocity, and the sky moves from dawn to night. Travel direction mirrors in Arabic.
6. **You be the dispatcher (playable).** A 30-second mini-game: drag incoming orders to drivers on a stylised map while a clock runs. Then "دع دفّة تديرها" runs the actual dispatch algorithm on the same orders and shows both results honestly. Fully operable by keyboard and touch.
7. **The price, opened up (interactive).** Choose city, distance and weight; the price number rolls, and a bar splits into driver share and Daffa share. It uses the real pricing engine through the API.
8. **The network (3D globe).** Camera flies from Cairo across the Gulf as arcs grow. Each country gets a chapter with its currency, cities and local time. Points are drawn as printed halftone dots.
9. **Services (shader index).** A giant typographic list. Hovering or focusing a service reveals its image in a distortion shader that follows the pointer. On touch, the row nearest the centre opens.
10. **The container (exploded 3D).** A container opens and separates into layers on scroll: intake, sorting, dispatch, tracking, settlement. Each layer carries a true miniature of the real dashboard UI.
11. **The app (3D phone).** A phone rotates while its screen changes through real captures of the built app, splitting into two devices for merchant and driver.
12. **Follow the cash (SVG ledger).** One 1,000-unit COD payment travels from recipient to driver to Daffa to merchant, while ledger rows write themselves and balance to zero.
13. **Drivers by night (headlights).** The screen is dark; the pointer or drag is a pair of headlights that reveals the driver message and an earnings estimate. Under reduced motion or keyboard use, everything is simply lit.
14. **Questions (envelopes).** FAQ items are envelopes whose letters slide out. Semantic, crawlable, with the answers in the HTML.
15. **Delivered (finale).** The parcel lands, the stub reaches 100%, and a rubber stamp hits "تم التسليم" with a real impact. The visitor signs with a finger or mouse, and the signature line becomes the call to action.

**Footer:** a conveyor belt carries the letters of the wordmark, which can be nudged. Full sitemap, language, theme, contacts.

### 4.3 Inner pages, each with its own signature

| Route | Content | Signature |
|---|---|---|
| `/how-it-works` | Full process from both sides | Split screen: merchant and driver timelines scroll in opposite directions and meet at handover |
| `/merchants` | Benefits, integrations, COD, onboarding | A store shelf that empties into parcels |
| `/drivers` | Requirements, earnings, application | Dashboard gauge whose needle follows an earnings calculator |
| `/services` + `/services/[slug]` (same-day, next-day, COD, scheduled routes, returns, intercity freight) | Real detail, limits, FAQ | Index: sorting belt. Each detail page: its own diagram |
| `/coverage` + `/coverage/[country]` (7) | Cities, currency, terms, local FAQ | Live map with a shared-element zoom into the country |
| `/pricing` | Calculator, zones, worked examples | A receipt that prints as options change |
| `/platform` | Ops system tour | Scroll-controlled zoom, from the city down to one database row |
| `/track` + `/track/[code]` | Public tracking, works with live data | Live map, a timeline that stamps itself |
| `/about` | Idea, principles, why no vehicles | Variable font weight driven by scroll |
| `/blog` + `/blog/[slug]` | 8 genuinely useful articles per language, MDX | Newspaper folding; reading progress as a route |
| `/help` + articles | Searchable help centre | Instant search with rearranging results |
| `/contact` | Form saved to the DB, WhatsApp, email | A letter that folds and sends |
| `/app` | App download page | Device parallax, QR code |
| `/privacy`, `/terms`, `/shipping-policy`, `/delete-account` | Full drafts flagged for legal review | Calm and readable |
| `404`, error, offline | Useful recovery | A lost parcel wandering the map |

Depth matters: the main pages need 6 to 10 substantial sections. The "no repeated mechanic" rule applies within a page and between neighbouring pages.

### 4.4 Site-wide features

Animated theme switch (a carbon sheet pulled across the page, no flash on load, system default), language switch that keeps the current page, a full-screen menu designed as a route map, a `Ctrl/Cmd+K` command palette, page transitions, a contextual cursor on fine pointers only, magnetic primary buttons, WhatsApp button, cookie preferences, newsletter, toasts, skeletons, designed empty and error states, installable PWA with an offline page, social share images, print styles for waybills. Sound is off by default with a visible toggle.

### 4.5 Motion engineering

- **Never split Arabic into letters.** It breaks joining. Split Arabic by word or line; per-character effects are Latin and digits only. Split after fonts load, and keep accessible text intact.
- Mirror every directional motion, horizontal scroll, path and gesture in RTL. Use CSS logical properties. Keep tracking codes, phone numbers and prices correctly isolated in mixed text.
- Content is visible in server HTML without JavaScript. Never ship text at `opacity: 0` waiting for a script.
- `prefers-reduced-motion` gets a designed, complete static version: no pinning, parallax or auto-motion. Also provide a motion toggle.
- Use `useGSAP`, `gsap.context` and `matchMedia`; clean everything up on route change. Refresh ScrollTrigger after fonts and images load.
- Animate transforms, opacity, clip-path and uniforms. Do not animate layout properties per frame.
- At most one active WebGL canvas at a time, dynamically imported, paused off-screen or in a hidden tab, DPR capped, geometry instanced, resources disposed. Weak devices, no WebGL or data-saver get a rendered poster.
- Do not hijack scroll speed, trap the wheel or block keyboard, find-in-page or anchor links. Keep pins short enough that scrolling always visibly does something.

### 4.6 Imagery

Produce 30+ original images in one art direction: miniature diorama world, matte paper and card materials, long low sun, strong carbon blue with yellow and pink accents, Egyptian and Gulf architecture, isometric or low three-quarter camera. No text, logos or real brands inside images.

Write `website/scripts/generate-images.ts` with a manifest: file, prompt, size, Arabic and English alt text, light and dark variants where needed. It does the following:
1. If an image API key is present in env (OpenAI, Gemini, fal or Replicate), generate with it. Check that provider's current docs for the model name.
2. **If no key exists, render the images yourself:** build real scenes in Three.js with proper lighting, soft shadows, depth and grain, and capture them at high resolution with headless Playwright. These are final assets, not grey placeholders.
3. Export AVIF and WebP with blur placeholders and wire them through `next/image`.

Cover the hero poster, every service, country, article, audience page, the app store art and the OG images. View every image and redo weak ones. Label illustrative people as nobody in particular, never as customers or staff.

---

## 5. SEO, GEO AND SPEED

**SEO:** static or cached marketing pages; localised metadata, canonical and hreflang (`ar`, `en`, `x-default`) on every page; XML sitemap, robots, breadcrumbs, internal links, generated OG images per page and language; one `h1` and a logical outline; private routes `noindex` and tracking pages out of the index. JSON-LD must match visible content: Organization, WebSite, Service, BreadcrumbList, FAQPage, Article. No ratings or LocalBusiness data without real facts.

**GEO (AI answer engines):** each key page opens with a direct 40–60 word answer to its main question, then specifics. Use question-shaped headings, comparison tables, definitions, dates and consistent entity facts. Publish `/llms.txt` and clean Markdown versions of key pages, and allow reputable AI crawlers in robots. All important content exists in server HTML, not only in canvas.

**Speed gates,** measured on a production build with Lighthouse mobile on Home, Pricing, Merchants and an article:
- Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO = 100
- LCP ≤ 2.5s, CLS ≤ 0.05, TBT ≤ 200ms
- The LCP element is HTML text or an optimised image, never canvas
- Initial marketing JS ≤ 200KB gzipped; Three.js loads only near its scene, after the page is interactive
- Scroll scenes hold about 60fps on desktop and stay smooth under 4× CPU throttling

If a gate fails, optimise and remeasure. Report real numbers. Never claim a score you did not measure.

---

## 6. BACKEND

### Domain model

`users, sessions, merchants, merchant_members, pickup_addresses, drivers, driver_documents, vehicles, countries, cities, zones, pricing_rules, orders, order_events, dispatch_offers, driver_locations, proofs_of_delivery, cod_collections, ledger_accounts, ledger_entries, payouts, invoices, support_tickets, ticket_messages, notifications, push_tokens, api_keys, webhooks, webhook_deliveries, leads, testimonials, audit_logs`

- **Money is integer minor units plus currency.** Respect decimals: EGP, SAR, AED and QAR have 2; **OMR, BHD and KWD have 3**. Never use floats.
- Double-entry ledger, append-only; every transaction balances. Corrections are reversing entries.
- Store UTC, show local time. Normalise phones to E.164. Tax rates are configuration per country.
- Indexes, foreign keys, constraints, migrations. Idempotency keys on order creation and money actions.

### Order state machine (enforced on the server, every transition logged)

`draft → confirmed → offering → assigned → picked_up → in_transit → out_for_delivery → delivered`
Branches: `delivery_failed → rescheduled | returning → returned`, and `cancelled` only before pickup. Reject illegal transitions with a clear error.

### Core engines (pure, unit-tested functions)

1. **Pricing:** zone, distance, weight, vehicle, speed and COD fee → merchant price, driver payout, Daffa margin. Warn when margin falls below the configured minimum. Distance uses an adapter: haversine with a road factor by default, a routing API when configured.
2. **Dispatch:** filter eligible drivers by vehicle, capacity, zone, online state and verified documents. Score by distance, current load, route fit, reliability and idle-time fairness. Offer to the best driver with a countdown, then the next. Store the reasons so ops can see *why*. Manual override always works. Two drivers can never win one order: use a transaction.
3. **Route batching:** sequence each driver's stops with nearest neighbour plus 2-opt.
4. **Settlement:** driver cash held, limits, merchant payable, payout batches and statements.

### API

Versioned `/api/v1` route handlers used by both web and app, with Zod validation, consistent errors, cursor pagination and an OpenAPI document at `/api/docs`. Merchants also get API keys, HMAC-signed webhooks with retries, and CSV bulk import with row-level errors. Live updates use SSE with polling fallback: in-process events locally, Postgres LISTEN/NOTIFY when on Postgres. State the hosting requirements this creates.

### Auth, roles and security

Better Auth with email/password and phone OTP, plus its Expo integration. Roles: merchant owner, merchant staff, driver, dispatcher, finance, admin. Authorise **every** query by role and ownership; one merchant must never reach another's data by changing an ID. OTPs are hashed, expiring and rate-limited; the development driver prints them to the console and must refuse to run in production. Add security headers with CSP, rate limits, validated private uploads, an audit log and no secrets in the client. Public tracking uses unguessable codes and shows status and approximate area only: no full name, phone, address or exact driver position outside active delivery.

### Adapters (local driver + production driver, selected by env)

SMS/OTP, WhatsApp, email, push, file storage, payments (Paymob for Egypt, Tap for the Gulf), routing, images. Use sandbox or test mode, verify webhook signatures, and list exactly which adapters were not tested against the live service.

### Merchant portal `/[locale]/merchant`

Overview, new order (fast form with live price), bulk import, orders with filters and saved views, order detail with live map and timeline, printable bilingual waybill with real barcode and QR, addresses, COD wallet and payouts, invoices, returns, analytics, team, API and webhooks, support, settings.

### Ops dashboard `/[locale]/ops`

Live control room (map, queue, alerts), drag-and-drop dispatch board, orders, driver applications and document review, driver profiles, merchants, pricing editor with a before/after margin preview, zones drawn on the map, COD reconciliation, payouts, ledger, margin analytics, tickets, leads, testimonials, users and roles, audit log, settings.

The dashboards belong to the same waybill world but are calm and dense: fast tables, keyboard shortcuts, small purposeful motion, no smooth scrolling, useful on a tablet.

### Seed and simulation

`npm run setup` migrates and seeds deterministic, plausible data across the seven countries, clearly marked as demo, with an account per role listed in `HANDOVER.md`. `npm run simulate` moves drivers and advances orders through the real API so the maps come alive. Seeding refuses to run in production.

---

## 7. MOBILE APP (`mobile-app/`)

Expo with the New Architecture, Expo Router, strict TypeScript, installed with `npx expo install` for compatible versions. Reanimated and Gesture Handler for motion, React Native Skia for custom drawing, MapLibre for maps, TanStack Query with persisted cache, SecureStore for tokens. Use a shared token file and `StyleSheet`. It must feel native, not like a wrapped website.

**One app, two modes chosen by account role, same visual world:** the merchant shell is pink-led, the driver shell yellow-led.

- **Shared:** animated splash that hands over seamlessly, 3-step gesture onboarding with the parcel moving through all three, language and theme, sign up, OTP with auto-fill, guest tracking, notifications inbox, support chat, profile, legal, **in-app account deletion**.
- **Merchant:** home, new order in under a minute (saved addresses, map pin, live price, summary that prints as a waybill), orders, live tracking, share tracking link, COD wallet, payouts, returns, scan.
- **Driver:** application with document capture, online/offline slide control, full-screen offer with a depleting countdown ring, haptics and clear earnings, today's optimised route, stop detail with call, WhatsApp and navigation hand-off, barcode scan at pickup, proof of delivery (recipient code, photo or signature), failed-delivery reasons, cash in hand, earnings, history.

**Signature moments:** tear the waybill by swiping to confirm an order; stamp "تم التسليم" with a haptic hit; a Skia route that draws itself; list-to-detail shared transitions; a wallet stack of statements.

**Field reality:** drivers lose signal. Queue status changes, scans and proofs offline, then sync in order with idempotency keys and visible sync state. Large touch targets, readable in sunlight, safe areas, dynamic text sizes, screen reader labels, full RTL including the restart needed when direction changes.

**Location:** collect only while a driver is online on an active shift, started by the driver, with an in-app explanation before the system prompt, a visible indicator, and an automatic stop at offline. Prefer while-in-use permission with an Android foreground service and avoid background permission if the platforms' current rules allow it. Check those docs.

### Store readiness

- `app.config.ts`: bundle identifiers, versioning, scheme, universal/app links, bilingual permission strings, icons, adaptive and themed icon, splash. `eas.json` with development, preview and production profiles producing APK, AAB and IPA.
- Target SDK and privacy manifest as the stores require today. Look up current policy.
- `mobile-app/store/`: Arabic and English names, subtitles, descriptions and keywords within the limits, release notes, privacy and data-safety answers derived from what the code really collects, age-rating answers, review notes with demo accounts, correctly sized screenshots from the running app, and a feature graphic.
- Verify: `npx expo-doctor` clean, type check, tests, `npx expo export` for both platforms, `npx expo prebuild` in a temporary copy. If an Android SDK is present, build and launch it. iOS needs macOS or EAS cloud; if you cannot run it, say so plainly.
- Signing and submission need the client's Apple, Google and Expo accounts. Do everything up to that point and give the exact remaining commands.

---

## 8. ORDER OF EXECUTION

1. Environment check, scaffold both projects, brand config, tokens, fonts, logo, `PROGRESS.md`.
2. Schema, migrations, seed, auth, engines with tests, API.
3. The full order lifecycle working in simple UI, tested end to end.
4. Imagery pipeline and assets.
5. Marketing shell and the shipment stub, then home sections **one at a time**: build, screenshot, critique, improve, tick.
6. Inner pages, blog, help, legal.
7. Merchant portal, then ops dashboard, then simulation.
8. Mobile app, using the same API; then its real screenshots go into home section 11 and `/app`.
9. SEO, GEO, performance, accessibility, security passes.
10. Full QA, fixes, handover.

If you can delegate to subagents, use them for independent pieces after step 3, keep creative direction yourself, and review what they return.

---

## 9. QUALITY GATES

**Look at your work.** Capture with Playwright at 390, 768, 1440 and 1920 wide, in Arabic and English, light and dark. For scroll scenes capture at 0, 25, 50, 75 and 100% of each pin. Open the images and judge them as a hard creative director:
- Would this section be memorable on its own, with the logo removed?
- Does it differ from every other section in layout **and** mechanic?
- Is the hierarchy obvious in a two-second glance?
- Is any Arabic clipped, disconnected, misaligned or awkwardly worded?
- Is there overlap, overflow, dead space, a blank mid-scroll frame or an unreadable pair?

Rework anything that is merely fine. Do at least two critique passes on the home page.

**Automated:**
- Type check, lint and production build pass with no errors in both projects; no console errors or hydration warnings on any route.
- Unit tests: pricing, currency decimals, dispatch, state machine, ledger balance.
- Integration tests: cross-tenant access denied, role access, double-accept race, idempotency, OTP limits.
- Playwright end to end in both languages: sign up → create order → dispatch → driver delivers → COD settles → public tracking shows delivered. Also contact form, driver application, theme, language, keyboard navigation.
- axe reports no serious issues; no broken internal links; no missing translation keys; no horizontal overflow at 360px.
- A fresh clone works by following only `HANDOVER.md`.

---

## 10. FINISH

Write `HANDOVER.md` for a non-technical client, Arabic first: what was built, how to run it, demo accounts, how to change name, colours, contacts and prices, every env var and where to get it, deployment for Vercel with managed Postgres and for a VPS with Docker (supply the Dockerfile and compose file), backups, store submission step by step, and content needing the owner's real facts or legal review.

Your final message is short: how to start both projects, measured Lighthouse results, tests passed, what you could not verify and why, and what the client must supply. State failures honestly.

**Begin now with step 1 and continue through step 10.**
