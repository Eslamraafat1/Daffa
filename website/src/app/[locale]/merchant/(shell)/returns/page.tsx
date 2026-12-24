import { setRequestLocale } from "next-intl/server";
import { Returns } from "@/components/merchant/returns";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Returns" : "المرتجعات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Returns />; }
