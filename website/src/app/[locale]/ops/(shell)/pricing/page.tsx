import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { PricingPage } from "@/components/ops/pricing";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Pricing" : "الأسعار" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="FINANCE" title={{ ar: "الأسعار", en: "Pricing" }}><PricingPage /></Gate>; }
