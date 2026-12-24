import { setRequestLocale } from "next-intl/server";
import { Import } from "@/components/merchant/import";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Import orders" : "استيراد شحنات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Import />; }
