import { setRequestLocale } from "next-intl/server";
import { Gate } from "@/components/ops/common";
import { Testimonials } from "@/components/ops/testimonials";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Testimonials" : "آراء العملاء" }; }
export default async function Page({ params }: { params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <Gate allow="ADMIN" title={{ ar: "آراء العملاء", en: "Testimonials" }}><Testimonials /></Gate>; }
