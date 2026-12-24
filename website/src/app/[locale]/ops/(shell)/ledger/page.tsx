import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Ledger } from "@/components/ops/ledger";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Ledger" : "دفتر القيود" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="FINANCE" title={{ ar: "دفتر القيود", en: "Ledger" }}><Ledger /></Gate>; }
