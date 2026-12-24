import { brand, isSet, type Placeholder } from "@/config/brand";
import type { L } from "@/lib/cn";
import type { Block } from "../help/types";

export type LegalSection = { id: string; title: L; body: Block[] };
export type LegalDoc = { slug: string; title: L; description: L; updated: string; reviewed: boolean; reviewNote: L; summary: L; sections: LegalSection[] };

/** A company fact from brand.ts, or a visible gap. Never an invented value. */
export const fact = (v: string | Placeholder, ar: string, en: string): L =>
  isSet(v) ? { ar: v, en: v } : { ar: `[يُستكمل: ${ar}]`, en: `[To be completed: ${en}]` };
export const ENTITY = fact(brand.legal.entity, "اسم الشركة المسجَّل", "registered company name");
export const REGISTRATION = fact(brand.legal.registration, "رقم السجل التجاري", "commercial registration number");
export const TAX_ID = fact(brand.legal.taxId, "الرقم الضريبي", "tax registration number");
export const ADDRESS = fact(brand.contact.address, "عنوان المقر", "registered office address");
export const EMAIL = fact(brand.contact.email, "البريد الإلكتروني", "contact email");
export const NAME: L = brand.name;

export const REVIEW_NOTE: L = {
  ar: "هذه مسودة كاملة كُتبت على أساس ما يفعله النظام فعلًا، ولم يراجعها محامٍ بعد. الأجزاء بين قوسين مربعين تنتظر بيانات الشركة. لا تُعد نهائية قبل المراجعة القانونية في كل بلد نعمل فيه.",
  en: "This is a complete draft based on what the system actually does. A lawyer hasn’t reviewed it yet. Parts in square brackets are waiting for company details. It isn’t final until it has been reviewed in each country we operate in.",
};
export const p = (ar: string, en: string): Block => ({ type: "p", text: { ar, en } });
export const h = (ar: string, en: string): Block => ({ type: "h", text: { ar, en } });
export const note = (ar: string, en: string): Block => ({ type: "note", text: { ar, en } });
export const list = (ar: string[], en: string[]): Block => ({ type: "list", items: { ar, en } });
export const steps = (ar: string[], en: string[]): Block => ({ type: "steps", items: { ar, en } });
