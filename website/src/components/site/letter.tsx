"use client";
import { useState, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useLocale } from "next-intl";
import { contactInput } from "@/contract/schemas";
import { motionOn } from "@/lib/motion";
import { play } from "@/lib/sound";
const TOPICS = [["merchant", "متجري", "my store"], ["driver", "العمل كسائق", "driving with you"], ["support", "شحنة أو مشكلة", "a parcel or a problem"], ["partnership", "شراكة", "a partnership"], ["press", "الصحافة", "press"], ["other", "شيء آخر", "something else"]] as const;
/** The form is a letter. When it is saved, the paper folds in thirds, goes into its envelope and leaves. */
export function Letter() {
  const l = useLocale(), ar = l === "ar", [st, setSt] = useState<"write" | "busy" | "fold" | "sent">("write"), [er, setEr] = useState<Record<string, boolean>>({}), [fail, setFail] = useState("");
  const say: Record<string, string> = ar ? { name: "اكتب اسمك، حرفين على الأقل", email: "البريد غير مكتمل", message: "اكتب عشرة أحرف على الأقل" } : { name: "Add your name, at least two letters", email: "That email looks incomplete", message: "Write at least ten characters" };
  const send = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const form = e.currentTarget, raw = { ...Object.fromEntries(new FormData(form)), locale: l }, v = contactInput.safeParse(raw); setFail("");
    if (!v.success) { const x = Object.fromEntries(v.error.issues.map((i) => [String(i.path[0]), true])); setEr(x); form.querySelector<HTMLElement>(`[name="${String(v.error.issues[0]!.path[0])}"]`)?.focus(); return; }
    setEr({}); setSt("busy");
    try { const r = await fetch("/api/v1/contact", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(v.data) }); if (!r.ok) throw new Error(String(r.status)); if (motionOn()) { setSt("fold"); play("print"); setTimeout(() => setSt("sent"), 2100); } else setSt("sent"); } catch (x) { setSt("write"); setFail((x as Error).message === "429" ? (ar ? "أرسلت عدة رسائل قبل قليل. انتظر دقائق ثم حاول." : "You've sent several messages. Wait a few minutes and try again.") : (ar ? "لم تُرسل الرسالة. ما كتبته ما زال هنا، حاول مجددًا." : "It didn't send. Your text is still here, so please try again.")); }
  };
  const inp = "w-full min-w-0 border-0 border-b-2 border-dashed border-current/60 bg-transparent px-1 py-2 font-semibold outline-none placeholder:text-[#565B82] focus:border-solid focus:border-[#2536D9]", err = (k: string) => er[k] && <span id={`e-${k}`} role="alert" className="mt-1 block text-base font-medium text-[#B3202E]">{say[k]}</span>;
  return (
    <div className="relative [perspective:1600px]" aria-live="polite">
      <AnimatePresence mode="wait">{st === "sent" ? (
        <motion.div key="sent" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} className="grid min-h-[34rem] content-center bg-white p-[clamp(1.5rem,5vw,4rem)] text-[#11153A]"><h2 className="display display-2">{ar ? "وصلتنا رسالتك" : "We've got your letter"}</h2><p className="mt-4 text-lg">{ar ? "يقرؤها شخص من الفريق ويرد على بريدك." : "Someone on the team will read it and reply by email."}</p><button onClick={() => setSt("write")} className="btn mt-7 w-fit bg-[#11153A] text-white">{ar ? "اكتب رسالة أخرى" : "Write another"}</button></motion.div>
      ) : (
        <motion.form key="form" noValidate onSubmit={send} className="relative bg-white px-[clamp(1.4rem,5vw,4.5rem)] py-[clamp(2rem,5vw,4rem)] text-[clamp(1.15rem,1.7vw,1.5rem)] leading-[2.1] text-[#11153A]" animate={st === "fold" ? { rotateX: [0, 0, 52, 52], scaleY: [1, 0.36, 0.36, 0.3], scale: [1, 0.82, 0.62, 0.5], y: [0, 0, -40, -700], x: [0, 0, 0, ar ? -500 : 500], rotate: [0, 0, 0, ar ? -14 : 14], opacity: [1, 1, 1, 0] } : {}} transition={{ duration: 2, times: [0, 0.35, 0.6, 1], ease: "easeInOut" }}>
          <i aria-hidden className="absolute inset-x-0 top-1/3 border-t border-[#11153A]/10" /><i aria-hidden className="absolute inset-x-0 top-2/3 border-t border-[#11153A]/10" />
          <p className="font-display text-[clamp(1.6rem,3vw,2.6rem)] font-extrabold">{ar ? "إلى فريق دفّة،" : "Dear Daffa,"}</p>
          <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2"><label className="flex flex-col"><span>{ar ? "أنا" : "I'm"}</span><input name="name" autoComplete="name" required aria-invalid={!!er.name} aria-describedby="e-name" placeholder={ar ? "اسمك" : "your name"} className={inp} />{err("name")}</label><label className="flex flex-col"><span>{ar ? "وأكتب بخصوص" : "writing about"}</span><select name="topic" defaultValue="merchant" className={`${inp} min-h-12 cursor-pointer`}>{TOPICS.map(([v, a, b]) => <option key={v} value={v}>{ar ? a : b}</option>)}</select></label></div>
          <label className="mt-4 block"><span className="sr-only">{ar ? "رسالتك" : "Your message"}</span><textarea name="message" required rows={5} aria-invalid={!!er.message} aria-describedby="e-message" placeholder={ar ? "اكتب هنا…" : "Write here…"} className="block w-full resize-y border-0 bg-[linear-gradient(#0000_calc(2.1em_-_1px),#11153A44_0)] bg-[length:100%_2.1em] bg-local p-0 leading-[2.1em] outline-none placeholder:text-[#565B82] focus-visible:bg-[linear-gradient(#0000_calc(2.1em_-_2px),#2536D9_0)]" />{err("message")}</label>
          <div className="mt-4 grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2"><label className="flex flex-col"><span>{ar ? "ردّوا عليّ على" : "Reply to me at"}</span><input name="email" type="email" required dir="ltr" autoComplete="email" aria-invalid={!!er.email} aria-describedby="e-email" placeholder="name@example.com" className={`${inp} rtl:text-right`} />{err("email")}</label><label className="flex flex-col"><span>{ar ? "أو اتصلوا بي (اختياري)" : "or call me (optional)"}</span><input name="phone" type="tel" dir="ltr" autoComplete="tel" placeholder="+20" className={`${inp} rtl:text-right`} /></label></div>
          <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -z-10 size-0 opacity-0" />
          {fail && <p role="alert" className="mt-4 text-lg font-medium text-[#B3202E]">{fail}</p>}
          <button disabled={st !== "write"} data-magnetic className="btn mt-8 bg-[#2536D9] text-lg text-white">{st === "busy" ? (ar ? "نرسلها…" : "Sending…") : (ar ? "اطوِ الرسالة وأرسلها" : "Fold and send")}</button>
        </motion.form>)}</AnimatePresence>
    </div>
  );
}
