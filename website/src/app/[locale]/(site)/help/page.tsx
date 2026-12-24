import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { HelpSearch } from "@/components/site/help-search";
import { AUDIENCES, HELP } from "@/content/help";
import { pick } from "@/lib/cn";
import { loc, meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/help", { title: { ar: "مركز المساعدة: إجابات للتاجر والسائق والمستلم", en: "Help centre for merchants, drivers and recipients" }, desc: { ar: "ابحث في إجابات قصيرة وواضحة عن الطلبات والتحصيل والتتبّع والورديات والحساب، أو اسأل فريقنا مباشرة.", en: "Search short, clear answers about orders, cash, tracking, shifts and your account, or ask our team directly." }, og: "help" });
export default async function Page({ params }: P) { const { locale: l } = await params; setRequestLocale(l); return <HelpSearch groups={AUDIENCES.map((a) => ({ id: a.id, label: pick(l, a.label), hint: pick(l, a.hint) }))} rows={HELP.map((h) => ({ slug: h.slug, audience: h.audience, title: pick(l, h.title), summary: pick(l, h.summary), keys: h.keywords[loc(l)].join(" ") }))} />; }
