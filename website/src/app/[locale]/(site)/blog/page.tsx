import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { Fold } from "@/components/site/paper";
import { Living } from "@/components/site/film";
import { Picture, type ImageKey } from "@/components/ui/picture";
import { brand } from "@/config/brand";
import { POSTS } from "@/content/blog";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
import { meta } from "@/lib/seo";
import { day, mins } from "./data";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/blog", { title: { ar: "المدوّنة: دروس عملية في الشحن والتحصيل", en: "Blog: practical lessons in shipping and cash" }, desc: { ar: "مقالات عملية للمتاجر والسائقين: تكلفة الشحن، والدفع عند الاستلام، وتقليل المرتجعات، والعناوين التي يصل إليها السائق.", en: "Practical writing for stores and drivers: what shipping costs, cash on delivery, fewer returns, and addresses a driver can find." }, og: "blog", md: true });
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar", [a, b, c, ...rest] = POSTS, n = brand.name[ar ? "ar" : "en"];
  const by = (p: (typeof POSTS)[number]) => <p className="mt-3 text-sm text-muted"><time dateTime={p.date}>{day(p.date, l)}</time>{ar ? "، " : ", "}{mins(p, l)}</p>;
  return (
    <div className="bg-sunk px-[clamp(0rem,3vw,3rem)] pb-24 pt-[88px]"><div className="mx-auto max-w-[1360px] shadow-[0_30px_60px_-40px_rgb(17_21_58/.5)]">
      <div className="bg-surface px-[clamp(1.1rem,3.5vw,3.5rem)] pb-10 pt-8">
        <div className="flex items-center justify-between gap-4 border-b border-ink pb-2 text-sm"><span>{day(a!.date, l)}</span><span>{ar ? "تصدر من الطريق" : "Written from the road"}</span></div>
        <h1 className="border-b-4 border-double border-ink pb-4 pt-6 text-center rtl:pb-8 rtl:pt-10 font-display text-[clamp(2.7rem,10.4vw,10rem)] font-extrabold leading-[1.35] ltr:leading-[1.05] ltr:tracking-[-.05em]">{ar ? `جريدة ${n}` : `The ${n} Post`}</h1>
        <article className="group relative grid gap-x-10 gap-y-6 pt-8 lg:grid-cols-[1.5fr_1fr]"><Living name={a!.image as ImageKey} l={l} eager sizes="(min-width:1024px) 55vw, 100vw" className="aspect-[16/10] w-full" /><div className="flex flex-col"><p className="font-semibold text-carbon">{pick(l, a!.tag)}</p><h2 className="mt-2 font-display text-[clamp(1.8rem,3.3vw,3.2rem)] font-extrabold leading-[1.4] ltr:leading-[1.06] ltr:tracking-[-.03em]"><Link href={`/blog/${a!.slug}`} className="decoration-carbon decoration-4 underline-offset-8 after:absolute after:inset-0 group-hover:underline">{pick(l, a!.title)}</Link></h2><p className="mt-4 text-lg leading-relaxed">{pick(l, a!.answer)}</p>{by(a!)}</div></article>
      </div>
      <Fold><div className="grid border-t border-dashed border-ink-muted px-[clamp(1.1rem,3.5vw,3.5rem)] py-10 md:grid-cols-2 md:divide-x md:divide-line rtl:md:divide-x-reverse">{[b!, c!].map((p, i) => <article key={p.slug} className={`group relative ${i ? "md:ps-10 max-md:mt-10" : "md:pe-10"}`}><Picture name={p.image as ImageKey} l={l} sizes="(min-width:768px) 45vw, 100vw" className="aspect-[2/1] w-full object-cover transition-transform duration-500 group-hover:-rotate-1 group-hover:scale-[1.02]" /><p className="mt-5 font-semibold text-carbon">{pick(l, p.tag)}</p><h2 className="mt-1 font-display text-[clamp(1.4rem,2.2vw,2.1rem)] font-bold leading-snug"><Link href={`/blog/${p.slug}`} className="decoration-carbon decoration-[3px] underline-offset-[6px] after:absolute after:inset-0 group-hover:underline">{pick(l, p.title)}</Link></h2><p className="mt-3 text-muted">{pick(l, p.description)}</p>{by(p)}</article>)}</div></Fold>
      <div className="bg-surface px-[clamp(1.1rem,3.5vw,3.5rem)] pb-14 pt-4"><div className="gap-x-10 border-t-2 border-ink md:columns-2 lg:columns-3 lg:[column-rule:1px_solid_var(--line)] md:[column-rule:1px_solid_var(--line)]">{rest.map((p) => <article key={p.slug} className="group relative break-inside-avoid border-b border-line py-7"><p className="text-sm font-semibold text-carbon">{pick(l, p.tag)}</p><h2 className="mt-1 font-display text-xl font-bold leading-snug"><Link href={`/blog/${p.slug}`} className="decoration-carbon decoration-2 underline-offset-4 after:absolute after:inset-0 group-hover:underline">{pick(l, p.title)}</Link></h2><p className="mt-2 text-muted">{pick(l, p.description)}</p>{by(p)}</article>)}</div></div>
    </div></div>
  );
}
