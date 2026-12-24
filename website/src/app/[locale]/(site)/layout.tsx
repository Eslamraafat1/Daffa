import type { ReactNode } from "react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { JsonLd, orgLd, siteLd } from "@/lib/seo";
import { Header } from "@/components/shell/header";
import { Footer } from "@/components/shell/footer";
import { SiteRuntime } from "@/components/shell/runtime";
export default async function SiteLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params; setRequestLocale(locale); const t = await getTranslations("nav");
  return <><a href="#main" className="btn btn-primary skip">{t("skip")}</a><Header /><main id="main" tabIndex={-1} className="outline-none">{children}</main><Footer locale={locale} /><SiteRuntime /><JsonLd data={{ "@graph": [orgLd(locale), siteLd(locale)] }} /></>;
}
