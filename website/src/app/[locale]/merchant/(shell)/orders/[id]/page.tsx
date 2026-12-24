import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { OrderDetail } from "@/components/merchant/order-detail";
type P = { params: Promise<{ locale: string; id: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { const { id, locale } = await params; return { title: /^DF/i.test(id) ? id.toUpperCase() : locale === "en" ? "Order" : "شحنة" }; }
export default async function Page({ params }: P) { const { locale, id } = await params; setRequestLocale(locale); return <OrderDetail id={decodeURIComponent(id)} />; }
