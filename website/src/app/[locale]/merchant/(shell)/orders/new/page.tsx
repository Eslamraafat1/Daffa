import { setRequestLocale } from "next-intl/server";
import { NewOrder } from "@/components/merchant/new-order";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "New order" : "شحنة جديدة" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <NewOrder />; }
