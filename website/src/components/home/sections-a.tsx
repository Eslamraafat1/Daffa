import { COPIES, MANIFESTO, STOPS } from "@/content/home";
import { Link } from "@/i18n/routing";
import { cn, pick } from "@/lib/cn";
import { Icon } from "../ui/icons";
import { Bars } from "../ui/barcode";
import { Picture } from "../ui/picture";
import { Fx } from "./fx";
type P = { l: string };
/* 3 ─ The printer: scroll feeds the paper, a print head sweeps each line, then the sheet tears off. */
export function Printer({ l }: P) {
  const ar = l === "ar", lines = pick(l, MANIFESTO);
  return (
    <Fx name="printer" id="manifesto" stage="340svh" className="bg-bg" label={ar ? "بيان دفّة" : "The Daffa manifesto"}>
      <div className="stage-pin still:py-24">
        <div data-slot className="flex justify-center motion:absolute motion:inset-x-0 motion:top-0 motion:bottom-[17svh] motion:overflow-clip">
          <div data-paper className="w-[min(88vw,780px)] motion:absolute motion:bottom-0" style={{ transformOrigin: "50% 100%" }}>
            <div className="perf-t bg-white px-[clamp(1.2rem,5vw,4rem)] pb-8 pt-10 text-[#11153A] shadow-[0_30px_60px_-30px_rgb(17_21_58/.5)] dark:bg-[#EEF0FF]">
              <h2 className="print mb-5 flex justify-between border-b-2 border-dashed border-[#11153A]/30 pb-3 text-xl"><span>{ar ? "بيان الشحنة" : "MANIFEST"}</span><span dir="ltr">No. 001</span></h2>
              <div className="print text-[clamp(1.6rem,min(4.6vw,6.1svh),3.15rem)] font-medium leading-[1.42]">{lines.map((x, i) => <p key={i} data-ln className={cn(i > 3 && i < 7 && "text-[#2536D9]")}>{x}</p>)}</div>
              <Bars seed="manifesto-daffa" n={70} className="mt-5 h-10 w-full" />
            </div>
          </div>
        </div>
        <div aria-hidden data-printer className="absolute bottom-0 left-1/2 z-10 h-[17svh] w-[min(96vw,900px)] -translate-x-1/2 still:hidden"><div className="mx-auto h-3 w-[94%] rounded-t-[6px] bg-[#070919]" /><div data-hd className="absolute start-[3%] top-0 h-3 w-16 bg-[#4354F0]" /><div className="flex h-full items-start justify-between bg-[#11153A] px-8 pt-6 dark:bg-[#1A2047]"><span className="flex gap-2.5"><i className="size-3.5 rounded-full bg-[#5FD6A2]" /><i data-led className="size-3.5 rounded-full bg-yellow" /></span><Bars seed="daffa" className="h-7 w-44 text-white/35" /></div></div>
      </div>
    </Fx>
  );
}
/* 4 ─ Three copies: full sheets slide over each other like a carbon form, each leaving its labelled edge. */
export function Copies({ l }: P) {
  return (
    <Fx name="copies" id="copies" stage="420svh" label={l === "ar" ? "ثلاث نسخ من بوليصة واحدة" : "Three copies of one waybill"}>
      <div className="stage-pin bg-bg">
        {COPIES.map((c, i) => (
          <article key={c.who} data-sheet className={cn(c.cls, "relative flex flex-col still:!top-0 motion:absolute motion:inset-x-0 motion:bottom-0")} style={{ top: `calc(${i} * clamp(44px, 6.4svh, 60px) + 72px)`, zIndex: i + 1 }}>
            <div data-carbon aria-hidden className="absolute inset-0 -z-10 bg-[#2536D9]" /><div aria-hidden className="absolute inset-0 -z-10 bg-inherit" />
            <header className="wrap flex h-[clamp(44px,6.4svh,60px)] shrink-0 items-center justify-between border-b-2 border-dashed border-current/30 font-semibold"><span>{pick(l, c.edge)}</span><span className="flex gap-3" aria-hidden>{[0, 1, 2, 3].map((k) => <i key={k} className="size-3.5 rounded-full bg-bg shadow-[inset_0_1px_2px_rgb(0_0_0/.4)]" />)}</span></header>
            {i === 0 && <div className="wrap grid flex-1 items-center gap-8 py-8 motion:max-md:pb-24 md:grid-cols-[1.25fr_1fr]"><div><h2 className="display display-2">{pick(l, c.title)}</h2><p className="mt-5 max-w-[36rem] text-lg text-muted md:text-xl">{pick(l, c.body)}</p><Link href={c.href} className="btn mt-7 bg-ink text-pink">{pick(l, c.cta)}</Link></div><ul className="divide-y-2 divide-dashed divide-current/25 border-y-2 border-dashed border-current/25 text-lg font-semibold md:text-2xl">{pick(l, c.points).map((p) => <li key={p} className="flex items-center justify-between gap-4 py-3 md:py-5">{p}<Icon name="check" className="size-6" /></li>)}</ul></div>}
            {i === 1 && <div className="relative flex flex-1 flex-col justify-between overflow-clip"><div className="wrap relative z-10 pt-8"><h2 className="display display-1 max-w-[13ch]">{pick(l, c.title)}</h2></div><div className="wrap relative z-10 pb-24 md:pb-10"><p className="mb-6 flex max-w-[30rem] flex-wrap gap-2">{pick(l, c.points).map((p) => <span key={p} className="border-2 border-current px-3 py-1 font-semibold">{p}</span>)}</p><p className="max-w-[30rem] text-lg text-muted md:text-xl">{pick(l, c.body)}</p><Link href={c.href} className="btn mt-6 bg-ink text-yellow">{pick(l, c.cta)}</Link></div><svg data-car aria-hidden viewBox="0 0 520 200" className="absolute -bottom-3 end-[21rem] w-[min(36vw,560px)] max-lg:hidden ltr:-scale-x-100" fill="none" stroke="#11153A" strokeWidth="7" strokeLinejoin="round"><path d="M20 150V112l54-14 52-58h150l74 58 120 16q28 6 30 36v0H20z" fill="#fff" /><path d="M96 98h232M200 42v56" /><circle cx="126" cy="152" r="33" fill="#11153A" /><circle cx="396" cy="152" r="33" fill="#11153A" /><circle cx="126" cy="152" r="10" fill="#FFD43B" /><circle cx="396" cy="152" r="10" fill="#FFD43B" /></svg></div>}
            {i === 2 && <div className="wrap flex flex-1 flex-col justify-center gap-5 py-6 motion:max-md:pb-24 md:gap-8 md:py-8"><h2 className="display display-2 mx-auto max-w-[18ch] text-center">{pick(l, c.title)}</h2><ol className="grid grid-cols-2 border-2 border-white/40 md:grid-cols-4">{pick(l, c.points).map((p, k) => <li key={p} className="border-white/40 p-3 max-md:[&:nth-child(-n+2)]:border-b-2 max-md:odd:border-e-2 md:p-7 md:[&:not(:last-child)]:border-e-2"><Icon name={(["route", "pin", "ledger", "users"] as const)[k]!} className="size-7 md:size-9" /><span className="mt-2 block font-semibold leading-snug md:mt-4 md:text-xl">{p}</span></li>)}</ol><div className="flex flex-wrap items-center justify-center gap-6"><p className="max-w-[38rem] text-lg text-muted">{pick(l, c.body)}</p><Link href={c.href} className="btn bg-white text-[#1B28A8]">{pick(l, c.cta)}</Link></div></div>}
          </article>))}
      </div>
    </Fx>
  );
}
/* 5 ─ The road: vertical scroll drives a van along a horizontal day, dawn to night. Mirrored in Arabic. */
export function Road({ l }: P) {
  const ar = l === "ar";
  return (
    <Fx name="road" id="road" stage="480svh" label={ar ? "كيف تعمل دفّة" : "How Daffa works"}>
      <div data-sky className="stage-pin bg-[#FFD9C2] text-[#11153A] still:py-20">
        <h2 className="display display-3 wrap absolute inset-x-0 top-24 z-10 max-md:top-20 still:static still:mb-10">{ar ? "يوم كامل على الطريق" : "One full day on the road"}</h2>
        <div data-sun aria-hidden className="absolute top-[20%] size-24 rounded-full bg-yellow still:hidden" />
        <div data-world className="absolute inset-y-0 start-0 flex motion:w-[520vw] still:static still:block">
          <svg aria-hidden className="absolute inset-x-0 bottom-0 h-full w-full still:hidden ltr:-scale-x-100" viewBox="0 0 5200 1000" preserveAspectRatio="none"><g data-far fill="#11153A" opacity=".13">{Array.from({ length: 44 }, (_, i) => { const h = 90 + ((i * 97) % 210); return <path key={i} d={i % 7 === 3 ? `M${i * 120} 700v-120q35-70 70 0v120z M${i * 120 + 84} 700v-230l9-34 9 34v230z` : `M${i * 120} 700v-${h}h${62 + (i % 3) * 18}v${h}z`} />; })}</g><path data-road d="M5200 760C4800 760 4700 660 4300 670S3700 800 3200 780S2500 640 2050 680S1350 800 950 770S300 700 0 720V1000H5200z" fill="#11153A" /><path data-lane d="M5200 860C4800 860 4700 760 4300 770S3700 900 3200 880S2500 740 2050 780S1350 900 950 870S300 800 0 820" fill="none" stroke="#FFD43B" strokeWidth="9" strokeDasharray="60 44" /></svg>
          <ol className="contents still:mx-auto still:grid still:max-w-[1440px] still:gap-8 still:px-6 md:still:grid-cols-5">
            {STOPS.map((s, i) => <li key={i} data-stop className="motion:absolute motion:top-[24%] motion:w-[min(78vw,25rem)] [--o:3%] md:[--o:6%] motion:md:top-[27%]" style={{ insetInlineStart: `calc(var(--o) + ${i * 19.6}%)` }}><p className="print text-[clamp(3.4rem,8vw,6.4rem)] font-semibold leading-none" dir="ltr" style={{ textAlign: ar ? "right" : "left" }}>{s.at}</p><h3 className="mt-2 font-display text-[clamp(1.5rem,2.6vw,2.3rem)] font-bold leading-snug">{pick(l, s.t)}</h3><p className="mt-2 text-lg leading-relaxed">{pick(l, s.b)}</p></li>)}
          </ol>
        </div>
        <div data-van aria-hidden className="absolute z-10 w-[clamp(150px,19vw,290px)] still:hidden" style={{ insetInlineStart: "22%", top: "61%" }}><svg viewBox="0 0 300 150" className="block w-full overflow-visible ltr:-scale-x-100"><g stroke="#11153A" strokeWidth="6" strokeLinejoin="round"><path d="M100 14h178a10 10 0 0 1 10 10v92H100z" fill="#fff" /><path d="M100 40H60L22 78v38h78z" fill="#fff" /><path d="M66 52h22v26H42z" fill="#11153A" /><path d="M100 70h188v18H100z" fill="#2536D9" /></g><path data-beam d="M20 92-150 74v62L20 104z" fill="#FFE9A8" opacity="0" />{[82, 232].map((x) => <g key={x} data-wheel><circle cx={x} cy="118" r="24" fill="#11153A" /><circle cx={x} cy="118" r="9" fill="#fff" /><path d={`M${x} 97v42M${x - 21} 118h42`} stroke="#A4A9D0" strokeWidth="4" /></g>)}</svg></div>
      </div>
    </Fx>
  );
}
export { Picture };
