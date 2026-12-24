# Notes for the reviewer

Paste this into App Store Connect (App Review Information) and Play Console (App access). The review server must be running the seeded demo data and be reachable over https.

> Daffa is a delivery app with two kinds of account. All data on the review server is demo data.
>
> **Merchant**: `merchant@demo.daffa.example`
> **Driver (approved)**: `driver@demo.daffa.example`
> **Driver (application in progress)**: `applicant@demo.daffa.example`
> Password for all three: `Daffa-demo-2026`
>
> **Merchant, about two minutes.** Sign in. Press "Write a new waybill", fill in any name, an Egyptian phone such as 01012345678, a street and the contents. Press "Print the waybill", then drag along the bottom of the form, or press the link under it, to confirm. Open the parcel to see its map and delivery code.
>
> **Driver.** Sign in and slide to start the shift. The app explains why it needs location before the system asks. Offers appear by themselves when an order is waiting nearby. Route shows today's stops. Open a stop marked for delivery and press "Hand over" to see code, photo and signature proof. Slide back to end the shift; the location notification disappears.
>
> **Recipient, no account.** On the sign-in screen press "Track a parcel, no account" and enter a code from the merchant's parcel list.
>
> **Location** is used only during a shift the driver starts, with a visible notification or indicator. "Always" access is never requested.
>
> **Account deletion**: More, Account and settings, Delete my account. Deletion is refused while a driver holds parcels or cash, and the app says what to finish first. To see it complete, create a new merchant account and delete that one.
>
> **Language and appearance**: More, Account and settings. Arabic is right to left; the app restarts once when the direction changes.

These accounts are for the demo server only. Do not create them, or load the demo seed, on a server with real customers.
