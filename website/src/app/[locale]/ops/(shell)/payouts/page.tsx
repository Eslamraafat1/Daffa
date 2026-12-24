import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Payouts } from "@/components/ops/payouts";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Payouts" : "التحويلات" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="FINANCE" title={{ ar: "التحويلات", en: "Payouts" }}><Payouts /></Gate>; }
