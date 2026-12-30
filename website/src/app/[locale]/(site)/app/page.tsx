import type { Metadata } from "next";
import QRCode from "qrcode";
import { setRequestLocale } from "next-intl/server";
import { ALT } from "@/components/home/phones";
import { Answer, Band, Qa } from "@/components/site/blocks";
import { Drift } from "@/components/site/devices";
import { Film } from "@/components/site/film";
import { brand, isSet } from "@/config/brand";
import { Link } from "@/i18n/routing";
import type { L } from "@/lib/cn";
import { abs, Crumbs, meta } from "@/lib/seo";
 
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/app", { title: { ar: "تطبيق دفّة للتاجر والسائق", en: "The Daffa app for merchants and drivers" }, desc: { ar: "تطبيق واحد بوضعين: أنشئ طلبًا وتابع محفظتك كتاجر، أو اقبل الطلبات واتبع مسارك كسائق. يعمل حتى مع ضعف الشبكة.", en: "One app, two modes: create orders and follow your wallet as a merchant, or accept jobs and follow your route as a driver. It works on a weak signal." }, og: "app", md: true });
const FAQ: { q: L; a: L }[] = [
  { q: { ar: "هل أحتاج التطبيق لأتابع شحنتي؟", en: "Do I need the app to track a parcel?" }, a: { ar: "لا. افتح رابط الرسالة في أي متصفح. التطبيق للتاجر والسائق، ويتيح التتبّع أيضًا.", en: "No. Open the link in your message in any browser. The app is for merchants and drivers, and it can track too." } },
  { q: { ar: "ماذا يحدث لو انقطعت الشبكة أثناء التوصيل؟", en: "What if the signal drops mid-delivery?" }, a: { ar: "يحفظ التطبيق ما فعلته، مسحًا كان أو صورة أو تسليمًا، ويرسله بترتيبه حين تعود الشبكة. وترى بنفسك ما لم يُرسل بعد.", en: "The app keeps what you did, whether a scan, a photo or a delivery, and sends it in order when you're back. You can see what's still waiting." } },
  { q: { ar: "متى يعرف التطبيق موقعي؟", en: "When does the app know my location?" }, a: { ar: "للسائق فقط، وفي ورديته التي يبدأها بنفسه. يظهر مؤشر طوال الوقت، ويتوقف عند إنهاء الوردية.", en: "Only for drivers, only during a shift they start themselves. An indicator shows the whole time, and it stops when the shift ends." } },
];
const Shot = ({ s, l, className, drift = 0 }: { s: string; l: string; className?: string; drift?: number }) => <img data-drift={drift} src={`/captures/app-${s}-${l}.webp`} alt={ALT[s]![l === "ar" ? 0 : 1]} width={390} height={844} loading="lazy" className={`rounded-[clamp(1.2rem,2.6vw,2.4rem)] border-[clamp(4px,.5vw,7px)] border-[#11153A] ${className ?? ""}`} />;
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar", { appStoreUrl: ios, playStoreUrl: play } = brand.app, out = isSet(ios) || isSet(play), qr = await QRCode.toString(abs(`/${l}/app`), { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#11153A", light: "#ffffff" } });
  return (
    <>
      <header className="copy-yellow relative overflow-clip"><Drift className="wrap grid min-h-[100svh] items-center gap-x-10 gap-y-8 pt-28 lg:grid-cols-[1.05fr_1fr]"><div className="z-10 pb-10"><Crumbs l={l} items={[{ href: "/app", t: { ar: "التطبيق", en: "The app" } }]} /><h1 className="display display-1 mt-6">{ar ? "الشغل كله في يدك" : "The whole job in your hand"}</h1><p className="mt-5 max-w-[32rem] text-xl">{ar ? "تطبيق واحد. يعرف من أنت، فيفتح لك ما يخصّك." : "One app. It knows which side you're on and opens the right one."}</p>
        {out ? <div className="mt-8 flex flex-wrap gap-3">{isSet(ios) && <a href={ios} className="btn bg-[#11153A] text-white">App Store</a>}{isSet(play) && <a href={play} className="btn bg-[#11153A] text-white">Google Play</a>}</div> : <div className="mt-8 flex max-w-[34rem] items-center gap-6 bg-white p-5"><span className="size-28 shrink-0 [&>svg]:size-full" role="img" aria-label={ar ? "رمز يفتح هذه الصفحة على هاتفك" : "Code that opens this page on your phone"} dangerouslySetInnerHTML={{ __html: qr }} /><p className="text-lg">{ar ? "التطبيق في طريقه إلى المتاجر. افتح هذه الصفحة على هاتفك، واستخدم دفّة من المتصفح إلى أن يصل." : "The app is on its way to the stores. Open this page on your phone and use Daffa in the browser until it lands."}</p></div>}</div>
        <div className="grid h-[70svh] grid-cols-2 items-start gap-5 lg:h-[100svh]"><Shot s="offer" l={l} drift={6} className="mt-10 w-full" /><Shot s="merchant-home" l={l} drift={18} className="mt-40 w-full" /></div></Drift></header>
      <Answer k="app" l={l} />
      <Film name="app-film" l={l} data={[ar ? 0 : 1, ar ? 1 : 0]} title={ar ? "تطبيق واحد، لكل طرف نصفه" : "One app, half for each side"} beats={(ar ? [["للتاجر: السعر أمامك", "عناوين محفوظة ودبّوس على الخريطة، وسعر يتحرّك قبل أن تؤكّد.", "new-order"], ["مزّق، وانطلق", "مزّق البوليصة بإصبعك فيصبح الطلب مؤكّدًا.", "waybill"], ["فلوسك واضحة", "محفظة تعرف منها أين كل مبلغ.", "wallet"], ["للسائق: اعرف قبل أن تقبل", "ترى الأجر والمسافة ومبلغ التحصيل، وأمامك 30 ثانية.", "offer"], ["يوم مرتّب", "محطاتك بالترتيب، والاتصال والملاحة بضغطة.", "route"], ["يعمل حيث تضعف الشبكة", "رمز أو توقيع أو صورة عند الباب. يحفظها التطبيق ويرسلها حين تعود الشبكة.", "proof"]] : [["Merchants: see the price first", "Saved addresses, a pin on the map, and a price that moves before you confirm.", "new-order"], ["Tear it, send it", "Tear the waybill with a finger and the order is confirmed.", "waybill"], ["Your money, in plain sight", "A wallet that shows where every amount is.", "wallet"], ["Drivers: know before you accept", "See the pay, the distance and the cash to collect, with 30 seconds to decide.", "offer"], ["A day in order", "Your stops in sequence, with calls and navigation one tap away.", "route"], ["Built for bad signal", "A code, signature or photo at the door. The app keeps it and sends it when you're back.", "proof"]]).map(([t, b, s]) => ({ t: t!, b, still: <Shot s={s!} l={l} className="mt-5 w-full max-w-[15rem]" /> }))} />
      <Qa l={l} items={FAQ} />
      <section className="border-t-2 border-dashed border-line"><div className="wrap flex flex-wrap items-center justify-between gap-6 py-10 text-lg"><p>{ar ? "تفضّل المتصفح؟ لوحة المتجر تعمل على أي شاشة." : "Rather use a browser? The merchant portal works on any screen."}</p><Link href="/sign-in" className="btn btn-line">{ar ? "ادخل من المتصفح" : "Sign in on the web"}</Link></div></section>
      <Band tone="yellow" title={ar ? "سيارتك جاهزة. وشغلك كمان." : "Your car is ready. So is your work."} href="/sign-up/driver" cta={ar ? "قدّم الآن" : "Apply now"} />
    </>
  );
}
