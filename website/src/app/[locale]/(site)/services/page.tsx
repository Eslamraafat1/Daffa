import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Answer, Band, DataTable, Qa } from "@/components/site/blocks";
import { Sorter } from "@/components/site/sorter";
import { Picture, type ImageKey } from "@/components/ui/picture";
import { SERVICES_INDEX } from "@/config/services-index";
import { SERVICE_COMPARE as COMPARE, SERVICE_DETAILS } from "@/content/services";
import { formatMoney } from "@/contract/money";
import { Link } from "@/i18n/routing";
import { pick, type L } from "@/lib/cn";
import { Crumbs, meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/services", { title: { ar: "خدمات الشحن: ست طرق، ومقارنة صريحة", en: "Shipping services: six ways, compared honestly" }, desc: { ar: "في اليوم نفسه، أو اليوم التالي، أو الدفع عند الاستلام، أو خطوط مجدولة، أو مرتجعات، أو بين المدن. قارن السعر والموعد والحدود واختر.", en: "Same day, next day, cash on delivery, scheduled routes, returns and intercity. Compare price, timing and limits, then choose." }, og: "services", md: true });
const FAQ: { q: L; a: L }[] = [
  { q: { ar: "هل أستطيع الجمع بين خدمتين؟", en: "Can I combine two services?" }, a: { ar: "نعم. الدفع عند الاستلام إضافة على أي خدمة توصيل، والمرتجع يُطلب من طلب سبق تسليمه أو تعذّر.", en: "Yes. Cash on delivery adds to any delivery service, and a return starts from an order that was delivered or failed." } },
  { q: { ar: "كيف أختار المركبة؟", en: "How do I choose the vehicle?" }, a: { ar: "الدراجة لما يحمله شخص في يد واحدة، والسيارة لما يدخل المقعد الخلفي، والفان لما يحتاج أكثر من ذلك. السعر يتغيّر أمامك مع كل اختيار.", en: "A bike for what fits in one hand, a car for what fits on the back seat, a van for anything more. The price changes in front of you as you choose." } },
  { q: { ar: "هل تشحنون من دولة إلى أخرى؟", en: "Do you ship between countries?" }, a: { ar: "لا، ليس الآن. الشحن داخل كل بلد من البلدان السبعة، بعملته وضريبته.", en: "Not at the moment. We ship within each of the seven countries, in its own currency and with its own tax." } },
];
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar", m = (v: number | null) => (v === null ? (ar ? "حسب الخدمة" : "Follows the service") : formatMoney(Math.round(v * 100), "EGP", ar ? "ar" : "en"));
  return (
    <>
      <header className="pt-32"><div className="wrap pb-10"><Crumbs l={l} items={[{ href: "/services", t: { ar: "الخدمات", en: "Services" } }]} /><h1 className="display display-1 mt-6 max-w-[13ch]">{ar ? "لكل طرد طريقته" : "Every parcel has its way"}</h1></div><Sorter /></header>
      <Answer k="services" l={l} />
      <section className="pile" aria-label={ar ? "الخدمات الست" : "The six services"}>{SERVICE_DETAILS.map((s, i) => { const n = SERVICES_INDEX.find((x) => x.slug === s.slug)!, flip = i % 2 === 1; return <Link key={s.slug} href={`/services/${s.slug}`} className={`group grid border-t-2 border-[#11153A] md:grid-cols-[1fr_1.2fr] ${["bg-[#FFD43B]", "bg-[#C7CEFF]", "bg-[#FFABC4]", "bg-[#EEF1FA]", "bg-[#FFD43B]", "bg-[#E9DFCB]"][i]}`}><div className={`flex flex-col justify-center px-[clamp(1.1rem,4vw,4rem)] py-10 ${flip ? "md:order-2" : ""}`}><h2 className="display display-1 group-hover:text-carbon">{pick(l, n.name)}</h2><p className="mt-3 max-w-[30rem] text-lg text-muted">{pick(l, n.short)}</p><ul className="mt-5 text-lg">{pick(l, s.suits).map((x) => <li key={x} className="border-t border-line py-2">{x}</li>)}</ul></div><div className="relative overflow-hidden"><Picture name={s.image as ImageKey} l={l} sizes="(min-width:768px) 55vw, 100vw" className="size-full object-cover max-md:aspect-[16/10] md:absolute md:inset-0 transition-transform duration-700 group-hover:scale-[1.04]" /></div></Link>; })}</section>
      <section className="border-t-2 border-ink bg-sunk"><div className="wrap py-[clamp(4rem,8vw,7rem)]"><h2 className="display display-3">{ar ? "المقارنة في جدول واحد" : "All six in one table"}</h2><DataTable className="mt-8" num={[1, 2]} caption={ar ? "بداية السعر في مصر بسيارة، قبل الضريبة. أسعار افتتاحية." : "Starting price in Egypt by car, before VAT. Opening prices."} head={ar ? ["الخدمة", "يبدأ من", "يشمل", "متى", "التحصيل", "الأنسب لـ"] : ["Service", "From", "Includes", "When", "Cash", "Best for"]} rows={COMPARE.map((c) => [<Link key="a" href={`/services/${c.slug}`} className="link">{pick(l, SERVICES_INDEX.find((s) => s.slug === c.slug)!.name)}</Link>, m(c.baseEgp), c.includedKm === null ? "–" : ar ? `${c.includedKm} كم` : `${c.includedKm} km`, pick(l, c.when), pick(l, c.cash), pick(l, c.bestFor)])} /></div></section>
      <Qa l={l} items={FAQ} />
      <Band tone="carbon" title={ar ? "لا تخمّن. احسب." : "Don't guess. Price it."} href="/pricing" cta={ar ? "احسب السعر" : "Get a price"} />
    </>
  );
}
