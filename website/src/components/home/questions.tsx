import type { CSSProperties } from "react";
import { FAQ } from "@/content/home";
import { Link } from "@/i18n/routing";
import { pick } from "@/lib/cn";
const TINT = ["bg-surface", "bg-pink text-on-copy", "bg-surface", "bg-surface", "bg-yellow text-on-copy", "bg-surface"];
/* 14 ─ Envelopes. Native disclosure: works without JavaScript, answers stay in the HTML, find-in-page opens the right one. */
export function Questions({ l }: { l: string }) {
  const ar = l === "ar";
  return (
    <section id="questions" aria-labelledby="faq-h" style={{ "--tall-s": "2130px", "--tall-l": "1370px" } as CSSProperties} className="skip-off bg-bg py-[clamp(5rem,10vw,9rem)]">
      <div className="wrap">
        <h2 id="faq-h" className="display display-2">{ar ? "بريدك، مفتوح" : "Your post, opened"}</h2>
        <div className="mt-12 columns-1 gap-8 md:columns-2 lg:gap-12">
          {FAQ.map((f, i) => (
            <details key={i} className="env group mb-10 break-inside-avoid" name="faq" open={i === 0}>
              <summary className={`relative block min-h-[13.5rem] cursor-pointer list-none overflow-clip shadow-[0_22px_44px_-30px_rgb(17_21_58/.55)] [&::-webkit-details-marker]:hidden ${TINT[i]}`}>
                <svg viewBox="0 0 600 220" preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none" stroke="currentColor" strokeOpacity=".22" strokeWidth="2" aria-hidden><path vectorEffect="non-scaling-stroke" d="M0 220 235 92M600 220 365 92" /></svg>
                <svg viewBox="0 0 600 130" preserveAspectRatio="none" className="flap absolute inset-x-0 top-0 h-[58%] w-full" aria-hidden><path d="M0 0h600L318 122q-18 10-36 0z" fill="var(--flap)" /><path d="M0 0 282 122q18 10 36 0L600 0" fill="none" stroke="currentColor" strokeOpacity=".3" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
                <h3 className="absolute inset-x-6 bottom-5 z-10 font-display text-[clamp(1.35rem,2.1vw,1.9rem)] font-bold leading-snug">{pick(l, f.q)}</h3>
              </summary>
              <div className="letter relative mx-4 bg-surface px-6 pb-7 pt-6 shadow-[0_18px_36px_-26px_rgb(17_21_58/.6)]"><p className="text-lg leading-relaxed">{pick(l, f.a)}</p></div>
            </details>))}
        </div>
        <p className="mt-4 text-lg">{ar ? "سؤالك ليس هنا؟ " : "Not in the pile? "}<Link href="/help" className="link font-semibold">{ar ? "ابحث في مركز المساعدة" : "Search the help centre"}</Link></p>
      </div>
    </section>
  );
}
