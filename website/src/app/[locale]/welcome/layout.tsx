import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import "@/components/auth/auth.css";
import { PortalProvider } from "@/components/portal/provider";
import { currentMe } from "@/components/portal/session";
type P = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> { return { title: (await params).locale === "en" ? "Welcome" : "أهلًا بك", robots: { index: false, follow: false } }; }
export default async function WelcomeLayout({ children, params }: P & { children: ReactNode }) { const { locale } = await params; setRequestLocale(locale); const s = await currentMe(); if (!s) redirect(`/${locale}/sign-in`); return <PortalProvider me={s.me}>{children}</PortalProvider>; }
