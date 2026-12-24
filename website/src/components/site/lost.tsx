"use client";
import { useLocale } from "next-intl";
import { Link } from "@/i18n/routing";
import { TrackField } from "../home/hero";
/** A parcel that has lost its way keeps circling the map until the visitor picks a street. */
export function Lost({ title, body, action }: { title: string; body: string; action?: { label: string; run: () => void } }) {
  const ar = useLocale() === "ar", P = "M120 130H420V330H760V130H1080V520H760V430H420V620H120Z";
  const go: [string, string, string, string][] = [["/", ar ? "الرئيسية" : "Home", "10%", "17%"], ["/merchants", ar ? "للتجار" : "Merchants", "66%", "13%"], ["/drivers", ar ? "للسائقين" : "Drivers", "76%", "66%"], ["/help", ar ? "المساعدة" : "Help", "12%", "80%"]];
  return (
    <section className="relative grid min-h-[100svh] place-items-center overflow-clip px-5 pb-16 pt-28"><svg aria-hidden viewBox="0 0 1200 750" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">{Array.from({ length: 28 }, (_, i) => <rect key={i} x={20 + (i % 7) * 172} y={18 + Math.floor(i / 7) * 184} width="140" height="152" fill="var(--sunk)" />)}<path d={P} fill="none" stroke="var(--carbon)" strokeWidth="5" strokeDasharray="3 15" strokeLinecap="round" /><g className="motion:animate-[ride_26s_linear_infinite] still:[offset-distance:14%]" style={{ offsetPath: `path("${P}")`, offsetRotate: "0deg" }}><path d="m0-34 32 16v34L0 32-32 16v-34Z" fill="#E3B68A" stroke="#11153A" strokeWidth="4" strokeLinejoin="round" /><path d="m-32-18 32 16 32-16M0-2v34" fill="none" stroke="#11153A" strokeWidth="4" strokeLinejoin="round" /></g></svg>
      <nav aria-label={ar ? "طرق للعودة" : "Ways back"} className="contents">{go.map(([h, t, x, y]) => <Link key={h} href={h} className="absolute z-10 hidden min-h-11 items-center bg-carbon px-4 font-semibold text-on-carbon hover:bg-ink hover:text-bg md:inline-flex" style={{ insetInlineStart: x, top: y }}>{t}</Link>)}</nav>
      <div className="relative z-10 w-full max-w-[38rem] bg-bg px-[clamp(1.2rem,4vw,3rem)] py-10"><h1 className="display display-2">{title}</h1><p className="lead mt-4">{body}</p>{action ? <button onClick={action.run} className="btn btn-primary mt-7">{action.label}</button> : <TrackField className="relative mt-7" />}<p className="mt-7 flex flex-wrap gap-x-6 md:hidden">{go.map(([h, t]) => <Link key={h} href={h} className="link inline-flex min-h-11 items-center font-semibold">{t}</Link>)}</p></div></section>
  );
}
