import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Tracker } from "@/components/site/tracker";
type P = { params: Promise<{ locale: string; code: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => ({ title: (await params).locale === "ar" ? "تتبّع الشحنة" : "Track parcel", robots: { index: false, follow: false }, referrer: "no-referrer" });
export default async function Page({ params }: P) { const { locale, code } = await params; setRequestLocale(locale); return <Tracker code={decodeURIComponent(code).toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 24)} />; }
