# From this folder to the stores

What is here: the listing text (`listing.json`), questionnaire answers (`answers.md`), reviewer notes (`review-notes.md`), screenshots, feature graphics and the 512 px Play icon. `npm run store:check` checks every limit.

## About the screenshots

They are real captures of this app with the seeded demo data, taken from its **web build** in a browser at the stores' pixel sizes. They were not taken on a phone. System bars are therefore absent, and maps, camera and fonts may differ slightly from a device. Before you submit, install the preview build and compare; if a screen looks different, retake it on the device. Apple requires screenshots to show the app in use.

In the English set the demo driver, store, address and recipients were given English names through the API while the pictures were taken; `shoot.mjs` puts the Arabic names back.

To retake them from the web build: start the website with demo data, run `npm run web:build`, `npm run web:serve`, then `node store/shoot.mjs`.

## You need

1. An Expo account, an Apple Developer Program membership and a Google Play Console account.
2. The API on a public https domain. Put the same domain in `website/src/config/brand.ts` (`domain`), then run `npm run contract:sync` in `website/`.
3. For Android push: a Firebase project, its `google-services.json`, and its service account key uploaded with `npx eas-cli credentials`.
4. On the website, so tracking links open the app: `/.well-known/apple-app-site-association` with your Team ID and `com.daffa.app`, and `/.well-known/assetlinks.json` with the SHA-256 of the Play signing key.

## Commands

```bash
cd mobile-app
npm ci
npx eas-cli login
npx eas-cli init                       # prints the project ID; put it in EAS_PROJECT_ID
npx eas-cli env:create --environment production --name EXPO_PUBLIC_API_URL --value https://your-domain --visibility plaintext
npx eas-cli env:create --environment production --name EAS_PROJECT_ID --value <id> --visibility plaintext
# repeat both for --environment preview

npx eas-cli build --profile preview --platform android      # an APK to install on a phone
npx eas-cli build --profile production --platform all       # AAB and IPA
npx eas-cli submit --profile production --platform ios
npx eas-cli submit --profile production --platform android  # Google requires the first upload by hand
```

## Check on a real phone before submitting

Shift location with the screen off, on Android and on iPhone. A push notification that opens the app. The restart after changing the language. Barcode scanning, the torch, the delivery photo. A full delivery in airplane mode, then the network back. TalkBack and VoiceOver on sign-in, the offer and proof screens. The largest system text size.
