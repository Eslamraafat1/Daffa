import { setRequestLocale } from "next-intl/server";
import { CHAPTERS } from "@/content/home";
import { priceOrder } from "@/engines/pricing";
import { COUNTRIES, ruleFor } from "@/server/seed/data";
import { brand } from "@/config/brand";
import { meta } from "@/lib/seo";
import { Hero } from "@/components/home/hero";
import { Mess } from "@/components/home/mess";
import { Stub } from "@/components/home/stub";
import { Dispatcher } from "@/components/home/dispatcher";
import { Price } from "@/components/home/price";
import { Network } from "@/components/home/network";
import { Services } from "@/components/home/services";
import { Container } from "@/components/home/container";
import { Phones } from "@/components/home/phones";
import { Cash } from "@/components/home/cash";
import { Night } from "@/components/home/night";
import { Questions } from "@/components/home/questions";
import { Voices } from "@/components/home/voices";
import { Finale } from "@/components/home/finale";
import { SERVICES_INDEX } from "@/config/services-index";
import { CURRENCIES } from "@/contract/money";
import { Copies, Printer, Road } from "@/components/home/sections-a";
import { Picture } from "@/components/ui/picture";
const countries = COUNTRIES.map((c) => ({ code: c.code, ar: c.ar, en: c.en, cod: c.u * 300 })), cities = COUNTRIES.flatMap((c) => c.cities.map(([id, ar, en]) => ({ id, country: c.code, ar, en })));
const quote = (code: string, distanceM: number, codMinor: number) => { const c = COUNTRIES.find((x) => x.code === code)!; return priceOrder({ ...ruleFor(c.u, "same_day", "car"), country: c.code, service: "same_day", vehicle: "car", currency: c.currency, taxBps: c.tax, minMarginBps: 1500, active: true } as Parameters<typeof priceOrder>[0], { distanceM, weightG: 2000, zoneTier: 1, codMinor }); };
const first = quote("EG", 9000, countries[0]!.cod), cash = quote("EG", 9000, 100_000), slug = (en: string) => en.toLowerCase().replace(/ /g, "-");
const CUR = { EGP: ["الجنيه المصري", "Egyptian pound"], SAR: ["الريال السعودي", "Saudi riyal"], AED: ["الدرهم الإماراتي", "UAE dirham"], OMR: ["الريال العُماني", "Omani rial"], BHD: ["الدينار البحريني", "Bahraini dinar"], KWD: ["الدينار الكويتي", "Kuwaiti dinar"], QAR: ["الريال القطري", "Qatari riyal"] } as const;
const net = COUNTRIES.map((c) => ({ slug: slug(c.en), ar: c.ar, en: c.en, cur: c.currency, curAr: CUR[c.currency][0], curEn: CUR[c.currency][1], dec: CURRENCIES[c.currency].decimals, tz: c.tz, cities: c.cities.map(([, ar, en, lat, lng]) => ({ ar, en, at: [lat, lng] as [number, number] })), stop: { lat: c.cities[0]![3], lng: c.cities[0]![4], cities: c.cities.map((x) => [x[3], x[4]] as [number, number]) } }));
const drive = COUNTRIES.map((c) => ({ code: c.code, ar: c.ar, en: c.en, cur: c.currency, pay: quote(c.code, 8000, 0).driverPayoutMinor }));
/** The home page has its own title and a description short enough for a result card. */
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params; return meta(l, "", { title: { ar: `${brand.name.ar} | ${brand.tagline.ar}`, en: `${brand.name.en} | ${brand.tagline.en}` }, desc: { ar: brand.description.ar, en: "Daffa is a shipping network with no fleet. It assigns merchants' orders to drivers with their own vehicles, tracks every parcel and settles cash on delivery." }, og: "home", md: true });
}
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params; setRequestLocale(l);
  return <><Hero poster={<><Picture name="hero" l={l} alt="" sizes="100vw" className="absolute inset-0 hidden size-full object-cover rtl:-scale-x-100 md:block" /><Picture name="hero-tall" l={l} alt="" sizes="100vw" className="absolute inset-0 size-full object-cover md:hidden" /></>} />
    <Mess />
    <Printer l={l} />
    <Copies l={l} />
    <Road l={l} />
    <Dispatcher />
    <Price countries={countries} cities={cities} first={first} />
    <Network countries={net} />
    <Services pictures={SERVICES_INDEX.map((s) => <Picture key={s.slug} name={s.slug} l={l} alt="" sizes="(pointer:coarse) 100vw, 1px" />)} />
    <Container />
    <Phones l={l} />
    <Cash l={l} q={cash} cod={100_000} />
    <Night countries={drive} />
    <Voices />
    <Questions l={l} />
    <Finale />
    <Stub chapters={CHAPTERS} />
  </>;
}
