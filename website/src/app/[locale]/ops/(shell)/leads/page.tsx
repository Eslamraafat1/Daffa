import { setRequestLocale } from "next-intl/server";
import { Leads } from "@/components/ops/leads";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Website messages" : "رسائل الموقع" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Leads />; }
