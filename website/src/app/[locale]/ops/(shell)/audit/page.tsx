import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Audit } from "@/components/ops/audit";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Audit log" : "سجل التغييرات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="ADMIN" title={{ ar: "سجل التغييرات", en: "Audit log" }}><Audit /></Gate>; }
