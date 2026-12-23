/**
 * THE one file that defines the brand. Change values here and they change on the
 * website, dashboards, emails, metadata and (after `npm run contract:sync`) the app.
 * `placeholder(...)` marks facts only the owner can supply. They are listed in HANDOVER.md,
 * and the UI hides them instead of showing invented data.
 */
export type Placeholder = { placeholder: true; note: string };
const placeholder = (note: string): Placeholder => ({ placeholder: true, note });
export const isSet = (v: string | Placeholder | undefined): v is string => typeof v === "string" && v.length > 0;

export type CountryCode = "EG" | "SA" | "AE" | "OM" | "BH" | "KW" | "QA";
export type CurrencyCode = "EGP" | "SAR" | "AED" | "OMR" | "BHD" | "KWD" | "QAR";

export const brand = {
  name: { ar: "دفّة", en: "Daffa" },
  /** Unvowelled spelling people type into search. */
  searchName: { ar: "دفة", en: "Daffa" },
  tagline: {
    ar: "لا نملك شاحنة واحدة. نُدير كل ما يتحرك.",
    en: "We don't own a single truck. We run everything that moves.",
  },
  description: {
    ar: "دفّة شبكة شحن بلا أسطول: تجمع طلبات المتاجر، وتوزعها على سائقين بسياراتهم الخاصة، وتتابع كل طرد، وتحصّل الدفع عند الاستلام وتسوّيه.",
    en: "Daffa is a shipping network with no fleet. It collects merchants' orders, assigns them to drivers with their own vehicles, tracks every parcel, and collects and settles cash on delivery.",
  },
  domain: "daffa.example",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  scheme: "daffa",
  trackingPrefix: "DF",
  contact: {
    email: placeholder("Public support email") as string | Placeholder,
    phone: placeholder("Public phone, E.164") as string | Placeholder,
    whatsapp: placeholder("WhatsApp Business number, digits only") as string | Placeholder,
    address: placeholder("Registered office address") as string | Placeholder,
  },
  social: {
    instagram: placeholder("Instagram URL") as string | Placeholder,
    x: placeholder("X URL") as string | Placeholder,
    linkedin: placeholder("LinkedIn URL") as string | Placeholder,
    facebook: placeholder("Facebook URL") as string | Placeholder,
  },
  legal: {
    entity: placeholder("Registered company name") as string | Placeholder,
    registration: placeholder("Commercial registration number") as string | Placeholder,
    taxId: placeholder("Tax registration number") as string | Placeholder,
    reviewed: false,
  },
  app: {
    iosBundleId: "com.daffa.app",
    androidPackage: "com.daffa.app",
    appStoreUrl: placeholder("App Store URL after approval") as string | Placeholder,
    playStoreUrl: placeholder("Google Play URL after approval") as string | Placeholder,
  },
  homeCountry: "EG" as CountryCode,
  countries: ["EG", "SA", "AE", "OM", "BH", "KW", "QA"] as CountryCode[],
} as const;

export type Locale = "ar" | "en";
export const locales = ["ar", "en"] as const;
export const defaultLocale: Locale = "ar";
