import { setRequestLocale } from "next-intl/server";
import { Invoices } from "@/components/merchant/invoices";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Invoices" : "الفواتير" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Invoices />; }
