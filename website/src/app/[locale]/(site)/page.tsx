import { setRequestLocale } from "next-intl/server";
import { CHAPTERS } from "@/content/home";
import { Hero } from "@/components/home/hero";
import { Mess } from "@/components/home/mess";
import { Stub } from "@/components/home/stub";
import { Copies, Printer, Road } from "@/components/home/sections-a";
import { Picture } from "@/components/ui/picture";
export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: l } = await params; setRequestLocale(l);
  return <><Hero poster={<><Picture name="hero" l={l} alt="" sizes="100vw" className="absolute inset-0 hidden size-full object-cover rtl:-scale-x-100 md:block" /><Picture name="hero-tall" l={l} alt="" sizes="100vw" className="absolute inset-0 size-full object-cover md:hidden" /></>} /><Mess /><Printer l={l} /><Copies l={l} /><Road l={l} /><Stub chapters={CHAPTERS} /></>;
}
