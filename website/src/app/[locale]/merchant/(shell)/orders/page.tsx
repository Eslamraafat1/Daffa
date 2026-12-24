import { setRequestLocale } from "next-intl/server";
import { Orders } from "@/components/merchant/orders";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Orders" : "الشحنات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Orders />; }
