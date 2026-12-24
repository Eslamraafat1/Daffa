import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignIn } from "@/components/auth/sign-in";
import { currentMe } from "@/components/portal/session";
import { landing } from "@/lib/home";
type P = { params: Promise<{ locale: string }>; searchParams: Promise<{ next?: string | string[] }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await params).locale === "en" ? "Sign in" : "الدخول" }; }
export default async function Page({ params, searchParams }: P) { const { locale } = await params, s = await currentMe(), { next } = await searchParams; if (s) redirect(`/${locale}${landing(s.me, typeof next === "string" ? next : null)}`); return <SignIn />; }
