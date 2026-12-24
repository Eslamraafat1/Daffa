# DECISIONS

- **Location:** built in `D:\daffa`. The original folder has Arabic characters and spaces, which break native Android builds.
- **TypeScript 6.0, not 7:** `typescript-eslint` (used by `eslint-config-next`) supports `<6.1`.
- **ESLint 9:** the newest major that every plugin in `eslint-config-next` accepts.
- **Images:** no image API key was present, so scenes are modelled and rendered in Three.js. The provider path is still implemented.
- **Browser:** tests use the installed Chrome (`channel: chrome`), avoiding a large download.
- **OTP:** our own hashed, expiring, rate-limited store plugged into Better Auth, because its docs do not document hashed OTP storage.
- **Android target SDK 36:** Expo SDK 58 default; Google Play has required API 36 since 31 Aug 2026.
- **Latin digits in both languages:** prices, codes and phones read the same in Egypt and the Gulf, and copy and paste cleanly.
- **Pinned scenes use CSS `position: sticky`, not ScrollTrigger pinning:** the height is known before first paint, so nothing shifts and find-in-page and anchors keep working. ScrollTrigger only reads progress.
- **Globe dots** come from Natural Earth (public domain), precomputed by `scripts/generate-land.ts`.
- **Handjet is not used for money:** its zero looks like an 8 at small sizes. Codes, counters and stamps still use it.
- **Phones on the home page are CSS 3D with real captures, not WebGL:** screens stay sharp and the page keeps one canvas at most.
- **Tracking pages are crawlable but `noindex`:** blocking them in robots.txt would stop crawlers from seeing the `noindex`.
- **Saudi National Address is mandatory for Saudi deliveries,** because carriers have been fined for accepting parcels without one since 1 January 2026 (Saudi Gazette, article 657863).
- **Test workers follow free memory:** each integration file holds its own database in memory.
- **E2E runs on the production build with its own database** in `.data/e2e`, so demo data is never touched.
