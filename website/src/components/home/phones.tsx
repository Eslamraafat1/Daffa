import { Fx } from "./fx";
import { Link } from "@/i18n/routing";
import { Icon } from "../ui/icons";
 
/** Real screens of the built app, captured by mobile-app/scripts/shots.mjs. */
export const SHOTS = { m: ["merchant-home", "new-order", "waybill", "wallet"], d: ["offer", "route", "proof"] } as const;
export const ALT: Record<string, [string, string]> = { "merchant-home": ["الشاشة الرئيسية للتاجر", "Merchant home screen"], "new-order": ["شاشة إنشاء طلب", "New order screen"], waybill: ["بوليصة تُمزَّق للتأكيد", "Waybill torn to confirm"], wallet: ["محفظة التحصيل", "COD wallet"], offer: ["عرض طلب للسائق", "Job offer for a driver"], route: ["مسار اليوم", "Today's route"], proof: ["إثبات التسليم", "Proof of delivery"] };
export function Phone({ who, l, shots, className }: { who: "m" | "d"; l: string; shots: readonly string[]; className?: string }) {
  return <div data-phone={who} className={`relative aspect-[390/844] h-[min(62svh,40rem)] [transform-style:preserve-3d] ${className ?? ""}`}>{[-9, -6, -3].map((z) => <i key={z} aria-hidden className={`absolute inset-0 rounded-[2.4rem] ${who === "m" ? "bg-[#D97F9A]" : "bg-[#D6A91B]"}`} style={{ transform: `translateZ(${z}px)` }} />)}<div className="absolute inset-0 overflow-hidden rounded-[2.4rem] border-[7px] border-[#11153A] bg-[#11153A]">{shots.map((s, i) => <img key={s} data-shot src={`/captures/app-${s}-${l}.webp`} alt={i === 0 ? ALT[s]![l === "ar" ? 0 : 1] : ""} width={390} height={844} loading="lazy" decoding="async" className="absolute inset-0 size-full rounded-[1.9rem] object-cover still:[&:not(:first-child)]:hidden" />)}</div></div>;
}
export function Phones({ l }: { l: string }) {
  const ar = l === "ar", text = "z-10 max-w-[21rem] motion:lg:max-w-[min(21rem,calc(46vw-28.7svh-3rem))] max-lg:absolute max-lg:inset-x-5 max-lg:bottom-24 max-lg:[@media(max-height:700px)]:[&_p]:hidden still:max-lg:static";
  return (
    <Fx name="phones" id="app" stage="430svh" className="copy-pink" label={ar ? "التطبيق" : "The app"}>
      <div className="stage-pin still:py-24"><i data-field aria-hidden className="absolute inset-y-0 end-0 w-full origin-right lg:w-1/2 scale-x-0 bg-[#FFD43B] rtl:origin-left still:hidden" />
        <div className="relative mx-auto grid h-full max-w-[1600px] items-center px-[clamp(1.1rem,4vw,4rem)] max-lg:pt-20 lg:grid-cols-[1fr_auto_1fr] still:gap-10">
          <div data-side="m" className={text}><h2 className="display display-3">{ar ? "في جيب التاجر" : "In the merchant's pocket"}</h2><p className="mt-3 text-lg">{ar ? "طلب في أقل من دقيقة، وبوليصة تمزّقها بإصبعك لتؤكّدها." : "An order in under a minute, and a waybill you tear with a finger to confirm."}</p></div>
          <div className="relative grid place-items-center [perspective:1500px] [transform-style:preserve-3d] max-lg:h-[58svh] max-lg:self-start max-lg:still:h-auto still:h-auto still:w-full still:grid-cols-2 still:gap-6"><Phone who="m" l={l} shots={SHOTS.m} className="motion:[grid-area:1/1] motion:max-lg:!h-[min(48svh,34rem)] still:max-lg:!h-auto still:max-lg:w-full still:max-lg:max-w-60" /><Phone who="d" l={l} shots={SHOTS.d} className="motion:[grid-area:1/1] motion:max-lg:!h-[min(48svh,34rem)] still:max-lg:!h-auto still:max-lg:w-full still:max-lg:max-w-60" /></div>
          <div data-side="d" className={`${text} lg:justify-self-end`}><h2 className="display display-3">{ar ? "وفي يد السائق" : "And in the driver's hand"}</h2><p className="mt-3 text-lg">{ar ? "أجر واضح قبل القبول، ومسار مرتّب، ويعمل حتى لو غابت الشبكة." : "Clear pay before accepting, a sorted route, and it keeps working when the signal drops."}</p><Link href="/app" className="btn mt-5 bg-[#11153A] text-white">{ar ? "شاهد التطبيق" : "See the app"}<Icon name="arrow" flip /></Link></div>
        </div></div>
    </Fx>
  );
}
