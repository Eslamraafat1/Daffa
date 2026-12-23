import type { L } from "@/lib/cn";
export type ServiceSlug = "same-day" | "next-day" | "cash-on-delivery" | "scheduled-routes" | "returns" | "intercity-freight";
export const SERVICES_INDEX: { slug: ServiceSlug; name: L; short: L }[] = [
  { slug: "same-day", name: { ar: "في اليوم نفسه", en: "Same day" }, short: { ar: "يُستلم ويُسلَّم قبل نهاية اليوم", en: "Collected and delivered before the day ends" } },
  { slug: "next-day", name: { ar: "اليوم التالي", en: "Next day" }, short: { ar: "أوفر، وبموعد واضح", en: "Costs less, still on a clear date" } },
  { slug: "cash-on-delivery", name: { ar: "الدفع عند الاستلام", en: "Cash on delivery" }, short: { ar: "نحصّل، ونسجّل، ونحوّل لك", en: "We collect it, record it and send it to you" } },
  { slug: "scheduled-routes", name: { ar: "خطوط مجدولة", en: "Scheduled routes" }, short: { ar: "نفس الموعد كل يوم لنفس الأحياء", en: "The same districts at the same hour, every day" } },
  { slug: "returns", name: { ar: "المرتجعات", en: "Returns" }, short: { ar: "طريق العودة محسوب من البداية", en: "The way back, planned from the start" } },
  { slug: "intercity-freight", name: { ar: "الشحن بين المدن", en: "Intercity freight" }, short: { ar: "حمولات أكبر بين مدن البلد الواحد", en: "Bigger loads between cities in one country" } },
];
