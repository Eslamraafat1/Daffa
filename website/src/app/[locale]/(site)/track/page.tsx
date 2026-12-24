import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { TrackField } from "@/components/home/hero";
import { Answer, Qa } from "@/components/site/blocks";
import { Picture } from "@/components/ui/picture";
import { meta } from "@/lib/seo";
type P = { params: Promise<{ locale: string }> };
export const generateMetadata = async ({ params }: P): Promise<Metadata> => meta((await params).locale, "/track", { title: { ar: "تتبّع شحنتك برقمها، بلا حساب", en: "Track your parcel by code, no account needed" }, desc: { ar: "اكتب رقم الشحنة الذي وصلك في الرسالة، وشاهد أين وصلت وما الخطوة القادمة. لا نطلب تسجيل دخول ولا نعرض بياناتك.", en: "Enter the code from your message to see where your parcel is and what happens next. No login, and none of your details on show." }, og: "track", md: true });
export default async function Page({ params }: P) {
  const { locale: l } = await params; setRequestLocale(l); const ar = l === "ar";
  return (
    <>
      <header className="relative flex min-h-[92svh] items-end overflow-clip"><Picture name="track" l={l} eager sizes="max(100vw, 123svh)" className="absolute inset-0 size-full object-cover" /><div className="wrap relative"><div className="perf-t w-full max-w-[44rem] bg-bg px-[clamp(1.2rem,4vw,3.5rem)] pb-12 pt-12"><h1 className="display display-2">{ar ? "أين طردي؟" : "Where's my parcel?"}</h1><p className="lead mb-7 mt-3">{ar ? "الرقم في الرسالة التي وصلتك، ويبدأ بـ DF." : "The code is in the message we sent you. It starts with DF."}</p><TrackField className="relative max-w-none" /></div></div></header>
      <Answer k="track" l={l} />
      <section className="copy-yellow"><div className="wrap grid gap-x-14 gap-y-10 py-[clamp(4rem,8vw,7rem)] md:grid-cols-3">{(ar ? [["سيسألك السائق عن رمز", "أربعة أرقام في رسالتك. أعطها له عند الباب فقط، بعد أن ترى الطرد."], ["جهّز المبلغ", "إن كان الدفع عند الاستلام، فالمبلغ مكتوب في رسالتك. لا يطلب السائق غيره."], ["لن تكون موجودًا؟", "أخبر السائق أو المتجر. يُعاد التسليم في موعد جديد بدل أن يضيع يومك."]] : [["The driver will ask for a code", "Four digits, in your message. Share them only at the door, once you've seen the parcel."], ["Have the cash ready", "If you're paying on delivery, the amount is in your message. The driver won't ask for anything else."], ["Going to be out?", "Tell the driver or the store. We'll set a new time instead of wasting your day."]]).map(([a, b]) => <div key={a} className="border-t-2 border-current pt-5"><h2 className="font-display text-2xl font-bold leading-snug">{a}</h2><p className="mt-3 text-lg">{b}</p></div>)}</div></section>
      <Qa l={l} items={[{ q: { ar: "الرقم لا يعمل. لماذا؟", en: "Why doesn't my code work?" }, a: { ar: "تأكد أنه يبدأ بـ DF ويليه عشرة رموز، من دون مسافات. لا يحتوي أي رقم على صفر أو واحد، ولا على الأحرف O وI وL وU، لأنها تتشابه.", en: "Check it starts with DF followed by ten characters. Codes never contain 0, 1, O, I, L or U, because they look alike, so check for a misread character." } }, { q: { ar: "لماذا لا أرى موقع السائق؟", en: "Why can't I see the driver?" }, a: { ar: "يظهر فقط وهو في طريقه إليك. قبل ذلك نعرض المنطقة التقريبية وحدها، حمايةً له ولك.", en: "Only while they're on the way to you. Before that we show an approximate area, for their safety and yours." } }, { q: { ar: "هل يستطيع غيري رؤية عنواني؟", en: "Can anyone else see my address?" }, a: { ar: "لا. صفحة التتبّع لا تعرض اسمًا ولا هاتفًا ولا عنوانًا، حتى لمن معه الرقم.", en: "No. The tracking page never shows a name, phone number or address, even to someone with the code." } }]} />
    </>
  );
}
