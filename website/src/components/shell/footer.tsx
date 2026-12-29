import type { CSSProperties } from "react";
import { getTranslations } from "next-intl/server";
import { brand, isSet } from "@/config/brand";
import { LEGAL, NAV } from "@/config/nav";
import { SERVICES_INDEX } from "@/config/services-index";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { Belt } from "./belt";
import { FooterControls, Newsletter } from "./footer-client";
export async function Footer({ locale: l }: { locale: string }) {
  const t = await getTranslations("news"), col = "space-y-1.5 [&_a]:inline-block [&_a]:py-1 hover:[&_a]:underline [&_a]:underline-offset-4", c = brand.contact, socials = Object.entries(brand.social).filter(([, v]) => isSet(v)) as [string, string][];
  return (
    <footer style={{ "--tall-s": "1620px", "--tall-l": "1040px" } as CSSProperties} className="skip-off relative overflow-clip bg-sunk pt-20">
      <div className="wrap grid gap-12 pb-14 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <div><h2 className="font-display text-2xl font-bold leading-snug">{t("title")}</h2><Newsletter /></div>
        <nav aria-label={l === "ar" ? "الصفحات" : "Pages"}><ul className={col}>{NAV.map((n) => <li key={n.href}><Link href={n.href}>{pick(l, n.label)}</Link></li>)}</ul></nav>
        <nav aria-label={l === "ar" ? "الخدمات" : "Services"}><ul className={col}>{SERVICES_INDEX.map((s) => <li key={s.slug}><Link href={`/services/${s.slug}`}>{pick(l, s.name)}</Link></li>)}<li><Link href="/track">{l === "ar" ? "تتبّع شحنة" : "Track a parcel"}</Link></li></ul></nav>
        <div className={col}>
          {isSet(c.email) && <p><a href={`mailto:${c.email}`}><bdi>{c.email}</bdi></a></p>}{isSet(c.phone) && <p><a href={`tel:${c.phone}`}><bdi>{c.phone}</bdi></a></p>}{isSet(c.address) && <p>{c.address}</p>}
          <p><Link href="/contact">{l === "ar" ? "اكتب لنا" : "Write to us"}</Link></p>{socials.map(([k, v]) => <p key={k}><a href={v} rel="noopener" target="_blank" className="capitalize">{k}</a></p>)}
          {LEGAL.map((x) => <p key={x.href}><Link href={x.href}>{pick(l, x.label)}</Link></p>)}
        </div>
      </div>
      <Belt word={l === "ar" ? brand.name.ar : brand.name.en} arabic={l === "ar"} hint={l === "ar" ? "ادفعها" : "Nudge it"} />
      <div className="bg-ink text-bg"><div className="wrap flex flex-wrap items-center gap-x-6 gap-y-2 py-4 text-sm"><p>© {new Date().getUTCFullYear()} {isSet(brand.legal.entity) ? brand.legal.entity : pick(l, brand.name)}</p><FooterControls /><a href="https://new-portfolio-ashy-xi.vercel.app" rel="author" target="_blank" className="hover:underline"><bdi dir="ltr">Built by Eslam Raafat</bdi></a></div></div>
    </footer>
  );
}
