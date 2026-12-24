import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { MerchantDetail } from "@/components/ops/merchant-detail";
type P = { params: Promise<{ locale: string; id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { locale } = await params; return { title: locale === "en" ? "Merchant" : "تاجر" }; }
export default async function Page({ params }: P) { const { locale, id } = await params; setRequestLocale(locale); return <MerchantDetail id={decodeURIComponent(id)} />; }
