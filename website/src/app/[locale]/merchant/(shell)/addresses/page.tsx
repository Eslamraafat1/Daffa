import { setRequestLocale } from "next-intl/server";
import { Addresses } from "@/components/merchant/addresses";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Pickup addresses" : "عناوين الاستلام" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Addresses />; }
