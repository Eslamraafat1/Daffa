import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Zones } from "@/components/ops/zones";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Zones" : "المناطق" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="DISPATCH" title={{ ar: "المناطق", en: "Zones" }}><Zones /></Gate>; }
