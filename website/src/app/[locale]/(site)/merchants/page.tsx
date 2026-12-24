import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Answer, Band, DataTable, Qa } from "@/components/site/blocks";
import { Shelf } from "@/components/site/shelf";
import { Picture } from "@/components/ui/picture";
import { Bars } from "@/components/ui/barcode";
import { Link } from "@/i18n/routing";
import { pick, type L } from "@/lib/cn";
import { cash, example } from "@/lib/prices";
import { Crumbs, meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/merchants", { title: { ar: "شحن للمتاجر: استلام من بابك وتحصيل واضح", en: "Shipping for stores: pickup at your door, clear cash" }, desc: { ar: "سائقون يستلمون من متجرك، وسعر كامل قبل التأكيد، ودفع عند الاستلام يعود إليك بكشف لكل طلب. أرسل من نموذج أو CSV أو متجرك مباشرة.", en: "Drivers collect from your store, you see the full price before you confirm, and cash on delivery comes back with a statement per order. Send by form, CSV or API." }, og: "merchants", md: true });
const WAYS: { t: L; b: L; k: string }[] = [
  { k: "form", t: { ar: "نموذج سريع", en: "A quick form" }, b: { ar: "عناوينك محفوظة والسعر يتحرّك مع كل خانة. أقل من دقيقة للطلب الواحد.", en: "Saved addresses, and a price that moves as you type. Under a minute an order." } }, { k: "csv", t: { ar: "ملف واحد", en: "One file" }, b: { ar: "حتى 500 طلب من ملف CSV. الصفوف السليمة تدخل، والخطأ يظهر برقم صفّه وسببه.", en: "Up to 500 orders in a CSV. Good rows go in; bad ones come back with their row number and the reason." } },
  { k: "api", t: { ar: "من متجرك مباشرة", en: "Straight from your store" }, b: { ar: "مفتاح برمجي ينشئ الطلبات، وإشعارات موقّعة تعود إليك مع كل تغيّر في الحالة.", en: "An API key creates orders, and signed webhooks tell your store about every change." } },
];
const STEPS: { t: L; b: L }[] = [{ t: { ar: "افتح الحساب", en: "Open the account" }, b: { ar: "بريد وكلمة مرور، أو رقم هاتف ورمز.", en: "Email and password, or a phone number and a code." } }, { t: { ar: "أضف عنوان الاستلام", en: "Add your pickup address" }, b: { ar: "ضع الدبّوس على باب المتجر لا على الشارع.", en: "Drop the pin on the shop door, not the street." } }, { t: { ar: "اكتب أول طلب", en: "Enter your first order" }, b: { ar: "راجع السعر، ثم أكّد.", en: "Check the price, then confirm." } }, { t: { ar: "اطبع وألصق", en: "Print and stick" }, b: { ar: "بوليصة واحدة على كل طرد، والباقي طريقنا.", en: "One waybill per parcel. The rest is our road." } }];
const FAQ: { q: L; a: L }[] = [
  { q: { ar: "هل هناك اشتراك أو حدّ أدنى للطلبات؟", en: "Is there a subscription or a minimum?" }, a: { ar: "لا يوجد أي منهما في القواعد الحالية. تدفع على كل طلب تؤكّده.", en: "Neither, under the current rules. You pay per confirmed order." } },
  { q: { ar: "من يضمن مبلغ التحصيل؟", en: "Who is accountable for the cash?" }, a: { ar: "كل مبلغ يُسجَّل على السائق لحظة التسليم، ولكل سائق حدّ نقدي لا يستقبل بعده طلبات تحصيل حتى يورّد ما معه. وترى في محفظتك أين يقف كل مبلغ.", en: "Each amount is booked to the driver at delivery, and every driver has a cash limit; past it they get no more cash orders until they hand it in. Your wallet shows where each amount stands." } },
  { q: { ar: "هل يستطيع موظفي استخدام الحساب؟", en: "Can my staff use the account?" }, a: { ar: "نعم. أضفهم كأعضاء فريق: ينشئون الطلبات ويتابعونها، وتبقى الأموال والمفاتيح لصاحب المتجر.", en: "Yes. Add them as team members: they create and follow orders, while money and keys stay with the owner." } },
  { q: { ar: "ماذا عن المرتجعات؟", en: "What about returns?" }, a: { ar: "تطلب الإرجاع من الطلب نفسه، ويعود الطرد بباركوده. التفاصيل في صفحة خدمة المرتجعات.", en: "Request a return from the order itself and the parcel comes back under its own barcode. The returns service page has the detail." } },
];
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar", q = example("EG", "next_day", "car", 12, 2, 75_000), m = (v: number) => cash(q, v, l);
  return (
    <>
      <Shelf note={ar ? "الرفّ فاضي. وكل طرد في طريقه." : "Shelf's empty. Everything's on its way."}><Crumbs l={l} items={[{ href: "/merchants", t: { ar: "للتجار", en: "Merchants" } }]} /><h1 className="display display-1 mt-7 max-w-[15ch]">{ar ? "رفّك يفرغ، ويومك لا." : "Clear the shelf, keep your day."}</h1><p className="mt-3 max-w-[34rem] text-lg text-muted md:text-xl">{ar ? "بِع كما تشاء. نستلم من بابك، ونوصّل، ونحصّل، ونعيد إليك مالك بكشف." : "Sell as much as you like. We collect from your door, deliver, take the cash and send it back with a statement."}</p></Shelf>
      <Answer k="merchants" l={l} />
      <section className="wrap py-[clamp(4rem,8vw,7rem)]"><h2 className="display display-2 max-w-[17ch]">{ar ? "ثلاث طرق لإرسال الطلب" : "Three ways to send an order"}</h2>
        <div className="mt-12 grid gap-x-12 gap-y-14 lg:grid-cols-[1fr_1.35fr]"><div className="space-y-10">{WAYS.map((w) => <div key={w.k} className="border-t-2 border-ink pt-4"><h3 className="font-display text-2xl font-bold">{pick(l, w.t)}</h3><p className="mt-2 text-lg text-muted">{pick(l, w.b)}</p></div>)}</div>
          <figure className="self-start bg-[#11153A] p-[clamp(1.2rem,3vw,2.4rem)] text-[#EEF0FF] lg:sticky lg:top-28"><figcaption className="mb-4 flex justify-between text-sm text-[#B9BEE4]"><span>{ar ? "طلب من متجرك إلى دفّة" : "From your store to Daffa"}</span><bdi>POST /api/v1/orders</bdi></figcaption><pre dir="ltr" className="overflow-x-auto text-left text-[clamp(.8rem,1.15vw,1rem)] leading-relaxed" tabIndex={0}><code>{`curl https://your-domain/api/v1/orders \\
  -H "Authorization: Bearer dk_live_…" \\
  -H "Idempotency-Key: store-10482" \\
  -d '{
    "pickupAddressId": "…",
    "service": "next_day",
    "recipientName": "Mona Adel",
    "recipientPhone": "+20 100 000 0000",
    "cityId": "giza",
    "addressLine": "12 Gamet El Dewal St",
    "contents": "Two linen shirts",
    "weightG": 900,
    "codMinor": 75000
  }'`}</code></pre><p className="mt-5 border-t border-dashed border-current/40 pt-4"><Link href="/api-docs" className="underline decoration-2 underline-offset-4">{ar ? "اقرأ توثيق الواجهة كاملًا" : "Read the full API reference"}</Link></p></figure></div></section>
      <section className="copy-pink"><div className="wrap grid items-start gap-x-16 gap-y-10 py-[clamp(4rem,9vw,8rem)] lg:grid-cols-[1fr_1.1fr]"><div><h2 className="display display-2">{ar ? "بعت بـ750. كم يعود إليك؟" : "You sold for 750. What comes back?"}</h2><p className="mt-5 max-w-[32rem] text-lg text-muted">{ar ? "مثال من القاهرة: طرد 2 كجم في اليوم التالي، لمسافة 12 كم، والمستلم يدفع نقدًا. أسعار افتتاحية، شاملة الضريبة." : "A Cairo example: 2 kg next-day over 12 km, with the recipient paying cash. Opening prices, tax included."}</p><p className="mt-7"><Link href="/pricing" className="btn bg-ink text-white">{ar ? "احسب على أرقامك" : "Try your own numbers"}</Link></p></div>
        <div className="perf-b bg-white px-7 pb-12 pt-8 text-[#11153A]"><Bars seed="merchant-net" className="h-10 w-full" /><dl className="mt-6 text-lg">{([[ar ? "دفع المستلم" : "Recipient paid", m(75_000)], [ar ? "الشحن" : "Shipping", `− ${m(q.subtotalMinor - q.codFeeMinor)}`], [ar ? "رسوم التحصيل" : "Cash handling", `− ${m(q.codFeeMinor)}`], [ar ? "ضريبة القيمة المضافة" : "VAT", `− ${m(q.taxMinor)}`]] as const).map(([a, b]) => <div key={a} className="flex justify-between border-b border-dashed border-[#11153A]/30 py-3"><dt>{a}</dt><dd className="font-semibold tabular-nums">{b}</dd></div>)}<div className="flex items-baseline justify-between pt-5"><dt className="font-display text-xl font-bold">{ar ? "يعود إليك" : "Back to you"}</dt><dd className="font-display text-[clamp(1.8rem,3.6vw,3rem)] font-extrabold">{m(75_000 - q.priceMinor)}</dd></div></dl></div></div></section>
      <section className="wrap grid items-center gap-12 py-[clamp(4rem,9vw,8rem)] lg:grid-cols-[1.2fr_1fr]"><Picture name="merchants" l={l} sizes="(min-width:1024px) 52vw, 100vw" className="w-full" /><div><h2 className="display display-3">{ar ? "ماذا يرى متجرك كل صباح؟" : "What does your store see each morning?"}</h2><ul className="mt-6 text-lg">{(ar ? ["الطلبات التي خرجت، والتي تنتظر سائقًا", "كل تعذّر تسليم مع سببه وزر القرار", "نقد مع السائقين، ونقد جاهز للتحويل", "نسبة التسليم من المحاولة الأولى حسب المدينة"] : ["Orders on the road, and those waiting for a driver", "Every failed delivery, its reason, and the button to decide", "Cash still with drivers, and cash ready to pay out", "First-attempt delivery rate, city by city"]).map((x) => <li key={x} className="border-b border-line py-4 font-medium">{x}</li>)}</ul></div></section>
      <section className="bg-sunk"><div className="wrap py-[clamp(4rem,8vw,7rem)]"><h2 className="display display-3 max-w-[24ch]">{ar ? "سائق خاص بك، أم دفّة؟" : "Your own driver, or Daffa?"}</h2><DataTable className="mt-8" caption={ar ? "مقارنة صريحة. لكل خيار وقته." : "An honest comparison. Each has its place."} head={ar ? ["", "سائق موظّف لديك", "دفّة"] : ["", "A driver you employ", "Daffa"]} rows={ar ? [["التكلفة", "راتب ووقود وصيانة، حتى في اليوم الهادئ", "على الطلب المؤكَّد فقط"], ["يوم الزحام", "سيارة واحدة بطاقتها", "أكثر من سائق على طلباتك"], ["التحصيل", "دفتر أو رسائل بينك وبينه", "قيد لكل مبلغ وكشف لكل طلب"], ["التتبّع", "مكالمة: وصلت فين؟", "رابط مباشر للمستلم"], ["متى يكون أنسب؟", "طلبات كثيرة ثابتة في حيّ واحد كل يوم", "طلبات متغيّرة، أو أكثر من حيّ ومدينة"]] : [["Cost", "Salary, fuel and repairs, even on a slow day", "Per confirmed order only"], ["A busy day", "One car's worth", "Several drivers on your orders"], ["Cash", "A notebook or messages between you", "An entry per amount, a statement per order"], ["Tracking", "A call: where are you?", "A live link for the recipient"], ["Better when", "You have many steady orders in one district daily", "Volume changes, or you serve several districts and cities"]]} /></div></section>
      <section className="wrap py-[clamp(4rem,8vw,7rem)]"><h2 className="display display-2">{ar ? "تبدأ في دقائق" : "Start in minutes"}</h2><ol className="mt-12 grid gap-y-10 md:grid-cols-4">{STEPS.map((s, i) => <li key={i} className="relative border-t-4 border-carbon pe-8 pt-6"><i aria-hidden className="absolute -top-[13px] start-0 size-[22px] rounded-full border-4 border-carbon bg-bg" /><h3 className="font-display text-xl font-bold">{pick(l, s.t)}</h3><p className="mt-2 text-muted">{pick(l, s.b)}</p></li>)}</ol></section>
      <Qa l={l} items={FAQ} className="border-t-2 border-dashed border-line" />
      <Band tone="pink" title={ar ? "أول طلب على الطريق اليوم" : "First order on the road today"} href="/sign-up" cta={ar ? "افتح حساب متجر" : "Open a store account"} />
    </>
  );
}
