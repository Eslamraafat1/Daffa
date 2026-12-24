# Store questionnaire answers

Every answer below comes from what the code does. If you add a feature that touches one of these, change the answer too.

## Apple: App Privacy

Tracking: **No**. There is no ad SDK, no analytics SDK and no advertising identifier.
All data below is **linked to the user**, used only for **App Functionality**. The same list is in `app.config.ts` (`privacyManifests`).

| Data type | Who | Where it comes from |
|---|---|---|
| Name, email address, phone number | Everyone | Sign-up, profile. Merchants also enter the recipient's name and phone on a waybill |
| Physical address | Merchants, recipients | Pickup addresses and waybills |
| Precise location | Drivers | Only between "start shift" and "end shift" (`src/location/gps.ts`). Merchants may use it once to place their store pin; it is stored only if they save the address |
| Photos or videos | Drivers | Document photos and the delivery photo. Photos are re-encoded on the phone before upload, which removes their location data (`src/lib/photo.ts`) |
| Customer support | Everyone | Messages in the support chat |
| User ID | Everyone | Account ID |
| Device ID | Everyone who allows notifications | Push token, removed on sign-out |
| Other financial info | Everyone | Cash collected, payouts, wallet, earnings, and the bank account (IBAN) or mobile wallet number that receives payouts. The app never sees a card number: payment opens the provider's page |
| Sensitive info | Drivers | National ID and driving licence photos, last four digits of the ID number, the recipient's signature |

## Google Play: Data safety

- Collects data: **Yes**. Shares data with third parties: **No** (service providers that act for Daffa do not count: push delivery, SMS, map tiles).
- Encrypted in transit: **Yes** in store builds, because `EXPO_PUBLIC_API_URL` must be an `https://` address.
- Users can ask for deletion: **Yes**. In the app: My account, Delete my account. On the web: `/delete-account`.
- Data types: name, email, user IDs, address, phone number, other personal info (ID documents); user payment info: **Yes** (the IBAN or mobile wallet that receives payouts); purchase history: **No**; other financial info; precise location; photos; other in-app messages; device or other IDs.
- Purpose for each: **App functionality**, plus **Account management** for name, email and phone. Not processed ephemerally. Required, except location and photos (drivers only) and notifications (optional).

## Google Play: permission declarations

- **Foreground service, type `location`**: "A driver starts a shift with a slide control. While the shift is on, the app reports the driver's position so nearby orders can be offered and the merchant and recipient can follow the parcel. A notification is visible the whole time. Ending the shift, signing out, or the server closing the shift stops it." Play asks for a short video: record sliding to start, the notification, and sliding to stop.
- **Background location**: not requested. `ACCESS_BACKGROUND_LOCATION` is in `blockedPermissions`.
- **Camera**: waybill barcode, delivery photo, driver documents.
- **Photos**: the system picker is used, so no photo permission is declared.
- **Notifications**: asked only when the user turns them on.

## Apple: background mode `location`

Same reason as above. The app asks only for "While Using", and iOS shows its location indicator during a shift.

## Age rating

- Apple: no violence, sexual content, gambling, contests, medical content, unrestricted web access or user-generated public content. Private messages exist only between the user and support. Expected result: **4+**. Driver accounts are for adults with a licence, which the terms and document review enforce.
- Google (IARC), category **Utility, Productivity, Communication, or Other**: No to every content question. "Shares the user's current physical location with other users": **Yes** (a driver on shift is visible to the merchant and recipient of the parcel being delivered). "Users can interact": **No** public interaction. "Digital purchases": **No**.
- Target audience: 18 and over.

## Other forms

- Export compliance: only standard HTTPS and system encryption. `usesNonExemptEncryption` is `false` in the config.
- Apple in-app purchase: not used. The app moves physical parcels, which guideline 3.1.3(e) excludes from in-app purchase.
- Sign in with Apple: not required. The app offers no third-party or social sign-in.
- Google financial features declaration: "My app doesn't provide any financial features" is the starting answer: the app shows money collected for delivered goods and pays it out, and offers no loan, investment or transfer between users. Confirm this with your adviser for each country.
- Category: Apple **Business**, secondary **Navigation**. Google **Business**.
