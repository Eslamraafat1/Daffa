import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Analytics } from "@/components/ops/analytics";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Margin" : "الهامش" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="FINANCE" title={{ ar: "الهامش", en: "Margin" }}><Analytics /></Gate>; }
