# DECISIONS

- **Location:** built in `D:\daffa`. The original folder has Arabic characters and spaces, which break native Android builds.
- **TypeScript 6.0, not 7:** `typescript-eslint` (used by `eslint-config-next`) supports `<6.1`.
- **ESLint 9:** the newest major that every plugin in `eslint-config-next` accepts.
- **Images:** no image API key was present, so scenes are modelled and rendered in Three.js. The provider path is still implemented.
- **Browser:** tests use the installed Chrome (`channel: chrome`), avoiding a large download.
- **OTP:** our own hashed, expiring, rate-limited store plugged into Better Auth, because its docs do not document hashed OTP storage.
- **Android target SDK 36:** Expo SDK 58 default; Google Play has required API 36 since 31 Aug 2026.
