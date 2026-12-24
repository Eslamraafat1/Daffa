import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Letter } from "@/components/site/letter";
import { Picture } from "@/components/ui/picture";
import { brand, isSet } from "@/config/brand";
import { Link } from "@/i18n/routing";
import { Crumbs, meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/contact", { title: { ar: "تواصل مع دفّة", en: "Contact Daffa" }, desc: { ar: "اكتب لفريق دفّة عن متجرك أو عن العمل كسائق أو عن شحنة تنتظرها. رسالتك تصل إلى شخص، والرد على بريدك.", en: "Write to the Daffa team about your store, driving with us, or a parcel you're waiting for. A person reads it and replies by email." }, og: "contact" });
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar", c = brand.contact;
  const ways: [string, string, string][] = [...(isSet(c.whatsapp) ? [[ar ? "واتساب" : "WhatsApp", `+${c.whatsapp}`, `https://wa.me/${c.whatsapp}`] as [string, string, string]] : []), ...(isSet(c.phone) ? [[ar ? "هاتف" : "Phone", c.phone, `tel:${c.phone}`] as [string, string, string]] : []), ...(isSet(c.email) ? [[ar ? "بريد" : "Email", c.email, `mailto:${c.email}`] as [string, string, string]] : [])];
  return (
    <div className="copy-pink pb-[clamp(4rem,9vw,8rem)] pt-32"><div className="wrap grid grid-cols-1 gap-x-16 gap-y-12 lg:grid-cols-[1fr_1.35fr]"><div><Crumbs l={l} items={[{ href: "/contact", t: { ar: "تواصل", en: "Contact" } }]} /><h1 className="display display-1 mt-6">{ar ? "اكتب لنا" : "Write to us"}</h1><p className="mt-4 max-w-[28rem] text-xl">{ar ? "رسالة عادية، يقرؤها إنسان." : "An ordinary letter, read by a person."}</p>
      {ways.length > 0 && <dl className="mt-10 border-t-2 border-current">{ways.map(([a, b, h]) => <div key={a} className="flex justify-between gap-6 border-b border-current/40 py-4"><dt className="font-semibold">{a}</dt><dd><a href={h} className="link" dir="ltr">{b}</a></dd></div>)}</dl>}
      <div className="mt-10 text-lg"><h2 className="font-display text-xl font-bold">{ar ? "ربما الإجابة أسرع هنا" : "This might be quicker"}</h2><p className="mt-2 flex flex-col items-start"><Link href="/track" className="link inline-flex min-h-11 items-center">{ar ? "أين طردي الآن؟" : "Where's my parcel?"}</Link><Link href="/help" className="link inline-flex min-h-11 items-center">{ar ? "ابحث في مركز المساعدة" : "Search the help centre"}</Link><Link href="/sign-up/driver" className="link inline-flex min-h-11 items-center">{ar ? "قدّم للعمل كسائق" : "Apply to drive"}</Link></p></div><Picture name="contact" l={l} sizes="(min-width:1024px) 38vw, 100vw" className="mt-10 w-full object-cover max-lg:hidden" /></div><Letter /></div></div>
  );
}
