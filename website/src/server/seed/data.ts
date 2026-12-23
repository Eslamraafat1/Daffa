import type { CountryCode, CurrencyCode } from "@/config/brand";
/** u = one local price unit in minor units. Prices and tax rates are starting values for the owner to confirm. */
export const COUNTRIES: { code: CountryCode; ar: string; en: string; currency: CurrencyCode; tax: number; tz: string; dial: string; u: number; cities: [id: string, ar: string, en: string, lat: number, lng: number][] }[] = [
  { code: "EG", ar: "مصر", en: "Egypt", currency: "EGP", tax: 1400, tz: "Africa/Cairo", dial: "20", u: 300, cities: [["cairo", "القاهرة", "Cairo", 30.0444, 31.2357], ["giza", "الجيزة", "Giza", 30.0131, 31.2089], ["alexandria", "الإسكندرية", "Alexandria", 31.2001, 29.9187], ["mansoura", "المنصورة", "Mansoura", 31.0409, 31.3785], ["tanta", "طنطا", "Tanta", 30.7865, 31.0004]] },
  { code: "SA", ar: "السعودية", en: "Saudi Arabia", currency: "SAR", tax: 1500, tz: "Asia/Riyadh", dial: "966", u: 100, cities: [["riyadh", "الرياض", "Riyadh", 24.7136, 46.6753], ["jeddah", "جدة", "Jeddah", 21.5433, 39.1728], ["dammam", "الدمام", "Dammam", 26.4207, 50.0888], ["makkah", "مكة المكرمة", "Makkah", 21.4225, 39.8262]] },
  { code: "AE", ar: "الإمارات", en: "United Arab Emirates", currency: "AED", tax: 500, tz: "Asia/Dubai", dial: "971", u: 100, cities: [["dubai", "دبي", "Dubai", 25.2048, 55.2708], ["abu-dhabi", "أبوظبي", "Abu Dhabi", 24.4539, 54.3773], ["sharjah", "الشارقة", "Sharjah", 25.3463, 55.4209]] },
  { code: "OM", ar: "عُمان", en: "Oman", currency: "OMR", tax: 500, tz: "Asia/Muscat", dial: "968", u: 100, cities: [["muscat", "مسقط", "Muscat", 23.588, 58.3829], ["salalah", "صلالة", "Salalah", 17.0151, 54.0924], ["sohar", "صحار", "Sohar", 24.3461, 56.7075]] },
  { code: "BH", ar: "البحرين", en: "Bahrain", currency: "BHD", tax: 1000, tz: "Asia/Bahrain", dial: "973", u: 100, cities: [["manama", "المنامة", "Manama", 26.2235, 50.5876], ["riffa", "الرفاع", "Riffa", 26.13, 50.555], ["muharraq", "المحرق", "Muharraq", 26.2572, 50.6119]] },
  { code: "KW", ar: "الكويت", en: "Kuwait", currency: "KWD", tax: 0, tz: "Asia/Kuwait", dial: "965", u: 80, cities: [["kuwait-city", "مدينة الكويت", "Kuwait City", 29.3759, 47.9774], ["hawalli", "حولي", "Hawalli", 29.3328, 48.0286], ["ahmadi", "الأحمدي", "Ahmadi", 29.0769, 48.0839]] },
  { code: "QA", ar: "قطر", en: "Qatar", currency: "QAR", tax: 0, tz: "Asia/Qatar", dial: "974", u: 100, cities: [["doha", "الدوحة", "Doha", 25.2854, 51.531], ["al-rayyan", "الريان", "Al Rayyan", 25.2919, 51.4244], ["al-wakrah", "الوكرة", "Al Wakrah", 25.1659, 51.5976]] },
];
const SERVICE = { same_day: { b: 20, km: 1, inc: 5 }, next_day: { b: 15, km: 0.8, inc: 7 }, scheduled: { b: 17, km: 0.8, inc: 7 }, intercity: { b: 35, km: 0.35, inc: 20 }, return: { b: 13, km: 0.8, inc: 7 } } as const;
const VEHICLE = { bike: 0.85, car: 1, van: 1.7 } as const;
export function ruleFor(u: number, service: keyof typeof SERVICE, vehicle: keyof typeof VEHICLE) {
  const s = SERVICE[service], v = VEHICLE[vehicle], r = (n: number) => Math.round(n * u * v), base = r(s.b), perKm = r(s.km);
  // The driver keeps the larger share; the per-km gap covers operations.
  return { baseMinor: base, includedKm: s.inc, perKmMinor: perKm, includedKg: vehicle === "van" ? 30 : 5, perKgMinor: r(0.5), tierStepBps: 1000, codFeeBps: 100, codFeeMinMinor: r(2), driverBaseMinor: Math.round(base * 0.62), driverPerKmMinor: Math.round(perKm * (service === "intercity" ? 0.62 : 0.55)), driverPerKgMinor: r(0.3), driverCodMinor: r(1) };
}
export const DEMO = {
  password: "Daffa-demo-2026",
  ops: [["admin", "سلمى الإدارة", "admin@demo.daffa.example"], ["dispatcher", "كريم التوزيع", "dispatch@demo.daffa.example"], ["finance", "هدى المالية", "finance@demo.daffa.example"]] as const,
  merchant: "merchant@demo.daffa.example", staff: "staff@demo.daffa.example", driver: "driver@demo.daffa.example", applicant: "applicant@demo.daffa.example",
  stores: { EG: ["متجر نول", "بيت الخزف"], SA: ["دكان العود"], AE: ["Palm & Paper"], OM: ["لبان مسقط"], BH: ["ركن اللؤلؤ"], KW: ["ورق وقهوة"], QA: ["سوق الدانة"] } as Record<CountryCode, string[]>,
  driverNames: ["محمود", "ياسر", "حسام", "طارق", "وليد", "سامي", "نبيل", "رامي", "فيصل", "ماجد", "سالم", "خالد", "بدر", "عمر", "جاسم", "ناصر"],
  recipients: ["منى", "أحمد", "ليلى", "يوسف", "نورة", "عبدالله", "Sara", "هالة", "علي", "مريم", "فهد", "Omar"],
  contents: ["ملابس", "كتب", "مستلزمات منزلية", "عطور", "إكسسوارات هاتف", "هدايا", "أدوات مكتبية", "أحذية"],
  streets: ["شارع النيل", "شارع الجامعة", "طريق الملك", "شارع السوق", "شارع الورد", "شارع البحر"],
};
export const PHONE: Record<CountryCode, (n: number) => string> = { EG: (n) => `+20100${String(1000000 + n)}`, SA: (n) => `+9665${String(10000000 + n)}`, AE: (n) => `+9715${String(10000000 + n)}`, OM: (n) => `+9689${String(1000000 + n)}`, BH: (n) => `+9733${String(1000000 + n)}`, KW: (n) => `+9655${String(1000000 + n)}`, QA: (n) => `+9745${String(1000000 + n)}` };
