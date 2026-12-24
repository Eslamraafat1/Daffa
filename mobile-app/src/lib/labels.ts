import type { Service, VehicleType } from "@/contract";
type L = { ar: string; en: string };
export const SERVICE_LABELS: Record<Service, L> = {
  same_day: { ar: "نفس اليوم", en: "Same day" }, next_day: { ar: "اليوم التالي", en: "Next day" }, scheduled: { ar: "بموعد", en: "Scheduled" }, intercity: { ar: "بين المدن", en: "Intercity" }, return: { ar: "مرتجع", en: "Return" },
};
export const VEHICLE_LABELS: Record<VehicleType, L> = { bike: { ar: "دراجة", en: "Bike" }, car: { ar: "سيارة", en: "Car" }, van: { ar: "فان", en: "Van" } };
export const DOC_LABELS: Record<string, L> = {
  national_id: { ar: "بطاقة الهوية", en: "National ID" }, driving_licence: { ar: "رخصة القيادة", en: "Driving licence" }, vehicle_registration: { ar: "رخصة المركبة", en: "Vehicle registration" }, portrait: { ar: "صورة شخصية", en: "Portrait photo" },
};
export const LINE_LABELS: Record<string, L> = {
  delivery: { ar: "تسليم", en: "Delivery" }, return: { ar: "إرجاع", en: "Return" }, payout: { ar: "تحويل", en: "Payout" }, topup: { ar: "سداد", en: "Top-up" }, deposit: { ar: "إيداع نقد", en: "Cash deposit" }, reversal: { ar: "تصحيح", en: "Correction" }, adjustment: { ar: "تسوية", en: "Adjustment" },
};
