import { setRequestLocale } from "next-intl/server";
import { Support } from "@/components/merchant/support";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Support" : "الدعم" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Support />; }
