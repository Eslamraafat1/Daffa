import type { L } from "@/lib/cn";
import type { IconName } from "@/components/ui/icons";
export type NavItem = { href: string; label: L; hint: L; icon: IconName; line: "merchant" | "driver" | "daffa" };
/** The site drawn as three transit lines. Colour always means who. */
export const NAV: NavItem[] = [
  { href: "/merchants", label: { ar: "للتجار", en: "Merchants" }, hint: { ar: "استلام يومي وتحصيل واضح", en: "Daily pickup, clear cash" }, icon: "store", line: "merchant" },
  { href: "/services", label: { ar: "الخدمات", en: "Services" }, hint: { ar: "ستّ طرق للشحن", en: "Six ways to ship" }, icon: "parcel", line: "merchant" },
  { href: "/pricing", label: { ar: "الأسعار", en: "Pricing" }, hint: { ar: "احسب سعرك الآن", en: "Work out your price" }, icon: "cash", line: "merchant" },
  { href: "/coverage", label: { ar: "التغطية", en: "Coverage" }, hint: { ar: "مصر والخليج", en: "Egypt and the Gulf" }, icon: "globe", line: "merchant" },
  { href: "/drivers", label: { ar: "للسائقين", en: "Drivers" }, hint: { ar: "اعمل بسيارتك", en: "Work with your own car" }, icon: "car", line: "driver" },
  { href: "/app", label: { ar: "التطبيق", en: "The app" }, hint: { ar: "للتاجر وللسائق", en: "For merchants and drivers" }, icon: "phone", line: "driver" },
  { href: "/how-it-works", label: { ar: "كيف نعمل", en: "How it works" }, hint: { ar: "من الطلب إلى التسوية", en: "From order to settlement" }, icon: "route", line: "daffa" },
  { href: "/platform", label: { ar: "المنصّة", en: "Platform" }, hint: { ar: "غرفة التحكم", en: "The control room" }, icon: "layers", line: "daffa" },
  { href: "/about", label: { ar: "عن دفّة", en: "About" }, hint: { ar: "لماذا بلا أسطول", en: "Why we own no fleet" }, icon: "hand", line: "daffa" },
  { href: "/blog", label: { ar: "المدوّنة", en: "Blog" }, hint: { ar: "دروس من الطريق", en: "Lessons from the road" }, icon: "doc", line: "daffa" },
  { href: "/help", label: { ar: "المساعدة", en: "Help" }, hint: { ar: "إجابات سريعة", en: "Quick answers" }, icon: "chat", line: "daffa" },
  { href: "/contact", label: { ar: "تواصل", en: "Contact" }, hint: { ar: "اكتب لنا", en: "Write to us" }, icon: "mail", line: "daffa" },
];
export const LEGAL: { href: string; label: L }[] = [
  { href: "/privacy", label: { ar: "الخصوصية", en: "Privacy" } }, { href: "/terms", label: { ar: "الشروط", en: "Terms" } }, { href: "/shipping-policy", label: { ar: "سياسة الشحن", en: "Shipping policy" } }, { href: "/delete-account", label: { ar: "حذف الحساب", en: "Delete account" } },
];
