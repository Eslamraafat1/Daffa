import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Dispatch } from "@/components/ops/dispatch";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Dispatch board" : "لوحة التوزيع" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="DISPATCH" title={{ ar: "لوحة التوزيع", en: "Dispatch board" }}><Dispatch /></Gate>; }
