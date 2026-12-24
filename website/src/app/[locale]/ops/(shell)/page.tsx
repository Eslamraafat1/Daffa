import { setRequestLocale } from "next-intl/server";
import { Control } from "@/components/ops/control";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Control room" : "غرفة التحكم" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Control />; }
