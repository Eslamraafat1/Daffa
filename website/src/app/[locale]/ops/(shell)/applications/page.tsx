import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Applications } from "@/components/ops/applications";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Driver applications" : "طلبات الانضمام" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="DISPATCH" title={{ ar: "طلبات الانضمام", en: "Driver applications" }}><Applications /></Gate>; }
