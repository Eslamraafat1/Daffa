import { setRequestLocale } from "next-intl/server";
import { Team } from "@/components/merchant/team";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Team" : "الفريق" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Team />; }
