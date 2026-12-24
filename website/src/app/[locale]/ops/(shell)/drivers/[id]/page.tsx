import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { DriverDetail } from "@/components/ops/driver-detail";
type P = { params: Promise<{ locale: string; id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { locale } = await params; return { title: locale === "en" ? "Driver" : "سائق" }; }
export default async function Page({ params }: P) { const { locale, id } = await params; setRequestLocale(locale); return <DriverDetail id={decodeURIComponent(id)} />; }
