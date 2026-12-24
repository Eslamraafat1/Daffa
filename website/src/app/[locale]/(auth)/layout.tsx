import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import "@/components/auth/auth.css";
import { PortalProvider } from "@/components/portal/provider";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default async function AuthLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) { setRequestLocale((await params).locale); return <PortalProvider>{children}</PortalProvider>; }
