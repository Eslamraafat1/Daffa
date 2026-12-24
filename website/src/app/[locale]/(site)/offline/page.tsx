import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Offline } from "@/components/site/offline";
export const metadata: Metadata = { title: "Offline", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Offline />; }
