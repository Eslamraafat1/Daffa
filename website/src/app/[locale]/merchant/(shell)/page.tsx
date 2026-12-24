import { setRequestLocale } from "next-intl/server";
import { Overview } from "@/components/merchant/overview";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Today" : "اليوم" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Overview />; }
