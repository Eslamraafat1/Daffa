import { setRequestLocale } from "next-intl/server";
import { Developers } from "@/components/merchant/developers";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Developers" : "المطوّرون" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Developers />; }
