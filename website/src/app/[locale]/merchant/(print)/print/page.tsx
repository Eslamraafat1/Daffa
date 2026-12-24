import { setRequestLocale } from "next-intl/server";
import { codesFor } from "@/components/portal/codes";
import { PrintBar } from "@/components/portal/print-bar";
import { currentActor } from "@/components/portal/session";
import { Waybill } from "@/components/portal/waybill";
import { orderDetail } from "@/server/services/orders";
export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) { return { title: (await params).locale === "en" ? "Waybills" : "بوالص الشحن" }; }
/** One A6 page per parcel. Codes that are not this store's are simply not found. */
export default async function Page({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ codes?: string }> }) {
  const { locale: l } = await params; setRequestLocale(l); const actor = (await currentActor())!, asked = [...new Set(((await searchParams).codes ?? "").split(",").filter((c) => /^[0-9A-Z]{6,20}$/.test(c)))].slice(0, 200), found = [];
  for (const c of asked) { const o = await orderDetail(actor, c).catch(() => null); if (o && o.status !== "draft") found.push(o); }
  const missing = asked.length - found.length;
  return (
    <>
      <style>{"@page{size:105mm 148mm;margin:0}"}</style>
      <PrintBar title={l === "en" ? `${found.length} ${found.length === 1 ? "waybill" : "waybills"}, A6` : `${found.length === 1 ? "بوليصة واحدة" : found.length === 2 ? "بوليصتان" : `${found.length} ${found.length < 11 ? "بوالص" : "بوليصة"}`}، مقاس A6`} hint={missing ? (l === "en" ? `${missing} could not be printed: drafts have no waybill yet.` : `تعذّرت طباعة ${missing}: المسودة ليس لها بوليصة بعد.`) : l === "en" ? "Choose A6 paper and no margins. Works on thermal and laser printers." : "اختر ورق A6 من دون هوامش. تصلح لطابعات الحرارة والليزر."} label={l === "en" ? "Print" : "اطبع"} />
      <main className="flex flex-wrap justify-center gap-6 p-6 print:block print:p-0">{found.map((o) => <Waybill key={o.id} o={o} codes={codesFor(o.code)} className="wb-sheet shadow-xl" />)}{!found.length && <p className="bg-white p-8 font-medium">{l === "en" ? "There is nothing to print here." : "لا يوجد ما يُطبع هنا."}</p>}</main>
    </>
  );
}
