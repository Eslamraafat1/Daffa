import { setRequestLocale } from "next-intl/server";
import { Settings } from "@/components/merchant/settings";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Settings" : "الإعدادات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Settings />; }
