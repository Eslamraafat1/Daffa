import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Cash } from "@/components/ops/cod";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Driver cash" : "النقد مع السائقين" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="FINANCE" title={{ ar: "النقد مع السائقين", en: "Driver cash" }}><Cash /></Gate>; }
