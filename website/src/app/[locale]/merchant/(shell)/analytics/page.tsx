import { setRequestLocale } from "next-intl/server";
import { AnalyticsPage } from "@/components/merchant/analytics";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Analytics" : "الأداء" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <AnalyticsPage />; }
