import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { DriverSignUp } from "@/components/auth/sign-up";
import { currentMe } from "@/components/portal/session";
import { homeFor } from "@/lib/home";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await params).locale === "en" ? "Apply to drive" : "قدّم للعمل سائقًا" }; }
export default async function Page({ params }: P) { const { locale } = await params, s = await currentMe(); if (s) redirect(`/${locale}${homeFor(s.me)}`); return <DriverSignUp />; }
