import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { brand } from "@/config/brand";
import { tokens } from "@/config/tokens";
import { routing } from "@/i18n/routing";
import { Providers } from "@/components/shell/providers";
import { fontVars } from "../fonts";
import "../globals.css";

export const generateStaticParams = () => routing.locales.map((locale) => ({ locale }));
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: [{ media: "(prefers-color-scheme: light)", color: tokens.light.bg }, { media: "(prefers-color-scheme: dark)", color: tokens.dark.bg }] };
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params, l = locale === "en" ? "en" : "ar";
  return { metadataBase: new URL(brand.url), title: { default: `${brand.name[l]} | ${brand.tagline[l]}`, template: `%s | ${brand.name[l]}` }, description: brand.description[l], applicationName: brand.name[l], manifest: "/manifest.webmanifest", formatDetection: { telephone: false } };
}
/** Before first paint: decide whether motion is on, so stages have their final height and nothing shifts. */
const BOOT = `(function(){var d=document.documentElement,m=null;try{m=localStorage.getItem("daffa-motion")}catch(e){}d.dataset.motion=m||(matchMedia("(prefers-reduced-motion: reduce)").matches?"off":"on")})()`;

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  return (
    <html lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className={fontVars} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: BOOT }} /></head>
      <body><NextIntlClientProvider><Providers>{children}</Providers></NextIntlClientProvider></body>
    </html>
  );
}
