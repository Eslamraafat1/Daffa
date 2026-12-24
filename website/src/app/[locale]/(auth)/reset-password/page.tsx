import type { Metadata } from "next";
import { Suspense } from "react";
import { setRequestLocale } from "next-intl/server";
import { ResetPassword } from "@/components/auth/password";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await params).locale === "en" ? "New password" : "كلمة مرور جديدة", referrer: "no-referrer" }; }
export default async function Page({ params }: P) { setRequestLocale((await params).locale); return <Suspense><ResetPassword /></Suspense>; }
