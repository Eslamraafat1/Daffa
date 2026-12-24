import { setRequestLocale } from "next-intl/server";
import { Merchants } from "@/components/ops/merchants";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Merchants" : "التجّار" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Merchants />; }
