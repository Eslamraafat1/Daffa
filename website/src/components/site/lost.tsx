"use client";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { TrackField } from "../home/hero";
import { Living } from "./film";
/** A driver circles the desert with the parcel right beside them, until the visitor picks a way out. */
export function Lost({ title, body, action }: { title: string; body: string; action?: { label: string; run: () => void } }) {
  const ar = useLocale() === "ar";
  const go: [string, string, string, string][] = [["/", ar ? "الرئيسية" : "Home", "58%", "16%"], ["/merchants", ar ? "للتجار" : "Merchants", "80%", "24%"], ["/drivers", ar ? "للسائقين" : "Drivers", "82%", "78%"], ["/help", ar ? "المساعدة" : "Help", "56%", "86%"]];
  return (
    <section className="relative grid min-h-[100svh] place-items-end overflow-clip bg-[#F1EADC] px-5 pb-10 pt-[42svh] md:place-items-center md:justify-items-start md:px-[6vw] md:pb-16 md:pt-28"><Living name="lost" l={ar ? "ar" : "en"} eager flip={ar} className="!absolute inset-0" /><i aria-hidden className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-bg from-50% to-transparent" />
      <nav aria-label={ar ? "طرق للعودة" : "Ways back"} className="contents">{go.map(([h, t, x, y]) => <Link key={h} href={h} className="absolute z-10 hidden min-h-11 items-center bg-carbon px-4 font-semibold text-on-carbon hover:bg-ink hover:text-bg md:inline-flex" style={{ insetInlineStart: x, top: y }}>{t}</Link>)}</nav>
      <div className="relative z-10 w-full max-w-[34rem] bg-bg shadow-[-12px_12px_0_var(--carbon)] px-[clamp(1.2rem,4vw,3rem)] py-10"><h1 className="display display-2">{title}</h1><p className="lead mt-4">{body}</p>{action ? <button onClick={action.run} className="btn btn-primary mt-7">{action.label}</button> : <TrackField className="relative mt-7" />}<p className="mt-7 flex flex-wrap gap-x-6 md:hidden">{go.map(([h, t]) => <Link key={h} href={h} className="link inline-flex min-h-11 items-center font-semibold">{t}</Link>)}</p></div></section>
  );
}
