import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Answer, Band, DataTable, Qa } from "@/components/site/blocks";
import { CoverageMap } from "@/components/site/coverage-map";
import { Picture, type ImageKey } from "@/components/ui/picture";
import { COUNTRY_CONTENT } from "@/content/countries";
import { formatMoney } from "@/contract/money";
import { Link } from "@/i18n/routing";
import { pick, type L } from "@/lib/cn";
import { Crumbs, meta } from "@/lib/seo";
import { COV } from "./data";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/coverage", { title: { ar: "أين تعمل دفّة؟ مصر ودول الخليج الست", en: "Where Daffa delivers: Egypt and the six Gulf states" }, desc: { ar: "المدن والعملة والضريبة وحدّ التحصيل في مصر والسعودية والإمارات وعُمان والبحرين والكويت وقطر، على خريطة حيّة.", en: "Cities, currency, tax and cash limits in Egypt, Saudi Arabia, the UAE, Oman, Bahrain, Kuwait and Qatar, on a live map." }, og: "coverage", md: true });
const FAQ: { q: L; a: L }[] = [
  { q: { ar: "مدينتي ليست على الخريطة. ماذا أفعل؟", en: "My city isn't on the map. What now?" }, a: { ar: "اكتب لنا اسمها من صفحة التواصل. نفتح المدن الجديدة حيث يوجد طلب وسائقون معًا، وطلبك جزء من القرار.", en: "Tell us through the contact page. New cities open where there are both orders and drivers, and your request counts towards that." } },
  { q: { ar: "هل السعر واحد في كل المدن؟", en: "Is the price the same in every city?" }, a: { ar: "القاعدة واحدة داخل البلد، والمنطقة تضيف نسبة صغيرة كلما بعدت عن المركز. تراها بندًا مستقلًا في السعر.", en: "One rule per country, plus a small zone percentage as you move away from the centre. It appears on its own line." } },
  { q: { ar: "هل تنتقل بياناتي بين البلدان؟", en: "Does my balance work across countries?" }, a: { ar: "لكل بلد حساب بعملته. لا نحوّل بين العملات ولا نخلط الأرصدة.", en: "Each country has its own account in its own currency. We don't convert or mix balances." } },
];
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar";
  return (
    <>
      <header className="grid pt-[72px] lg:h-[100svh] lg:min-h-[640px] lg:grid-cols-[minmax(20rem,30rem)_1fr]"><div className="flex flex-col justify-center px-[clamp(1.1rem,4vw,4rem)] py-10"><Crumbs l={l} items={[{ href: "/coverage", t: { ar: "التغطية", en: "Coverage" } }]} /><h1 className="display display-2 mt-6">{ar ? "سبع دول، والخريطة حيّة" : "Seven countries, one live map"}</h1><p className="lead mt-4">{ar ? "اختر بلدًا، ونقترب منه." : "Choose a country and we'll fly you in."}</p></div><CoverageMap countries={COV} className="h-[64svh] border-ink lg:h-auto lg:border-s-2" /></header>
      <Answer k="coverage" l={l} />
      <section aria-label={ar ? "الدول" : "Countries"} className="border-y-2 border-[#11153A]"><ul className="strips">{COUNTRY_CONTENT.map((c, i) => { const v = COV[i]!; return <li key={c.slug}><Link href={`/coverage/${c.slug}`} className="group absolute inset-0 text-white"><Picture name={c.image as ImageKey} l={l} sizes="(min-width:900px) 55vw, 100vw" className="absolute inset-0 size-full object-cover group-hover:scale-[1.04]" /><span className="absolute inset-0 bg-gradient-to-t from-[#0B0E24] from-18% via-[#0B0E24]/80 via-38% to-transparent to-75%" /><span className="absolute inset-x-0 bottom-0 block p-5 lg:min-h-[13rem]"><h2 className="font-display font-extrabold leading-tight">{ar ? v.ar : v.en}</h2><p className="more mt-2 text-lg">{v.cities.map((x) => (ar ? x.ar : x.en)).join(ar ? "، " : ", ")}</p></span></Link></li>; })}</ul></section>
      <section className="wrap py-[clamp(4rem,8vw,7rem)]"><h2 className="display display-3">{ar ? "ما الذي يتغيّر من بلد إلى آخر؟" : "What changes from country to country?"}</h2><DataTable className="mt-8" num={[1, 2, 3]} caption={ar ? "إعدادات افتتاحية يديرها فريق التشغيل" : "Opening settings, managed by operations"} head={ar ? ["البلد", "العملة", "الضريبة", "أقصى تحصيل للطلب"] : ["Country", "Currency", "Tax", "Most cash per order"]} rows={COUNTRY_CONTENT.map((c, i) => [ar ? COV[i]!.ar : COV[i]!.en, pick(l, c.currencyName), c.taxPct ? `${c.taxPct}%` : ar ? "لا توجد حاليًا" : "None at present", formatMoney(c.codLimit * 10 ** c.decimals, c.currency, ar ? "ar" : "en")])} /></section>
      <Qa l={l} items={FAQ} className="border-t-2 border-dashed border-line" />
      <Band tone="carbon" title={ar ? "مدينتك مغطاة؟ ابدأ." : "Your city's covered? Start."} href="/sign-up" cta={ar ? "افتح حساب متجر" : "Open a store account"} />
    </>
  );
}
