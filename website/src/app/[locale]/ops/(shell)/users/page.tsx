import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Users } from "@/components/ops/users";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Users" : "المستخدمون" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="ADMIN" title={{ ar: "المستخدمون", en: "Users" }}><Users /></Gate>; }
