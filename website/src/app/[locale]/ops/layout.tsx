import type { Metadata } from "next";
import type { ReactNode } from "react";
import { setRequestLocale } from "next-intl/server";
import { PortalProvider } from "@/components/portal/provider";
import { requireArea } from "@/components/portal/session";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> { const l = (await params).locale; return { title: l === "en" ? "Operations" : "العمليات", robots: { index: false, follow: false } }; }
export default async function OpsLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const { me } = await requireArea(locale, "/ops");
  return <PortalProvider me={me}>{children}</PortalProvider>;
}
