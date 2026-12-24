import { setRequestLocale } from "next-intl/server";
import { Drivers } from "@/components/ops/drivers";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Drivers" : "السائقون" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Drivers />; }
