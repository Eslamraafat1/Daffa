import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Settings } from "@/components/ops/settings";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Settings" : "الإعدادات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="ADMIN" title={{ ar: "الإعدادات", en: "Settings" }}><Settings /></Gate>; }
