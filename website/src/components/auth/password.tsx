"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { Link } from "@/i18n/routing";
import { auth, authText } from "@/lib/auth-client";
import { Btn, Note, TextField, useL, useZodForm } from "../portal";
import { AuthSheet } from "./sheet";
const forgot = z.object({ email: z.email() }), reset = z.object({ password: z.string().min(8).max(128) });
export function ForgotPassword() {
  const { t, l } = useL(), f = useZodForm(forgot, { email: "" }), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [sent, setSent] = useState<string | null>(null), email = f.watch("email");
  const go = async (v: { email: string }) => { setBusy(true); setErr(null); const r = await auth.requestPasswordReset({ email: v.email, redirectTo: `${window.location.origin}/${l}/reset-password` }); setBusy(false); if (r.error) setErr(authText(r.error, l)); else setSent(v.email); };
  return <AuthSheet line="daffa" title={{ ar: "نسيت كلمة المرور؟", en: "Forgot your password?" }} lead={{ ar: "نرسل رابطًا إلى بريدك لتختار كلمة جديدة.", en: "We'll email you a link to choose a new one." }} seed={email} slip={[{ k: { ar: "يصل الرابط إلى", en: "The link goes to" }, v: email, ltr: true }]} foot={<Link href="/sign-in" className="link font-medium">{t({ ar: "عُد إلى الدخول", en: "Back to sign in" })}</Link>}>
    {sent ? <div role="status" className="space-y-4"><h2 className="font-display text-xl font-bold leading-relaxed">{t({ ar: "تحقّق من بريدك", en: "Check your inbox" })}</h2><p>{t({ ar: "إذا كان هذا البريد مسجّلًا لدينا فسيصله رابط صالح لساعة واحدة:", en: "If this address has an account, a link that lasts one hour is on its way:" })} <bdi dir="ltr" className="break-all font-semibold">{sent}</bdi></p><Btn onClick={() => setSent(null)}>{t({ ar: "أرسل إلى بريد آخر", en: "Try another email" })}</Btn></div>
      : <form noValidate className="space-y-5" onSubmit={(e) => void f.handleSubmit(go)(e)}><TextField form={f} name="email" type="email" ltr label={t({ ar: "البريد الإلكتروني", en: "Email" })} autoComplete="email" />{err && <Note tone="bad">{err}</Note>}<Btn type="submit" kind="primary" size="md" busy={busy}>{t({ ar: "أرسل الرابط", en: "Send the link" })}</Btn></form>}</AuthSheet>;
}
/** Used for a forgotten password and, with ?welcome=1, for people an admin or a store has just added. */
export function ResetPassword() {
  const { t, l } = useL(), sp = useSearchParams(), token = sp.get("token"), welcome = sp.get("welcome") === "1", f = useZodForm(reset, { password: "" }), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [state, setState] = useState<"form" | "done" | "dead">(!token || sp.get("error") ? "dead" : "form");
  const go = async (v: { password: string }) => { setBusy(true); setErr(null); const r = await auth.resetPassword({ newPassword: v.password, token: token! }); setBusy(false); if (r.error?.code === "INVALID_TOKEN") setState("dead"); else if (r.error) setErr(authText(r.error, l)); else setState("done"); };
  return <AuthSheet line="daffa" title={welcome ? { ar: "أهلًا بك في الفريق", en: "Welcome to the team" } : { ar: "كلمة مرور جديدة", en: "A new password" }} lead={welcome ? { ar: "حسابك جاهز. اختر كلمة المرور لتبدأ.", en: "Your account is ready. Choose a password to start." } : undefined}>
    {state === "dead" ? <div className="space-y-4"><h2 className="font-display text-xl font-bold leading-relaxed">{t({ ar: "هذا الرابط لم يعد صالحًا", en: "This link no longer works" })}</h2><p>{t({ ar: "انتهت مدته أو استُخدم من قبل.", en: "It has expired or was already used." })}</p><Btn kind="primary" size="md" href="/forgot-password">{t({ ar: "اطلب رابطًا جديدًا", en: "Get a new link" })}</Btn></div>
      : state === "done" ? <div role="status" className="space-y-4"><h2 className="font-display text-xl font-bold leading-relaxed">{t({ ar: "حُفظت كلمة المرور", en: "Password saved" })}</h2><p>{t({ ar: "ادخل بها الآن.", en: "Use it to sign in now." })}</p><Btn kind="primary" size="md" href="/sign-in">{t({ ar: "ادخل", en: "Sign in" })}</Btn></div>
      : <form noValidate className="space-y-5" onSubmit={(e) => void f.handleSubmit(go)(e)}><TextField form={f} name="password" type="password" ltr label={t({ ar: "كلمة المرور الجديدة", en: "New password" })} hint={t({ ar: "8 أحرف على الأقل", en: "At least 8 characters" })} autoComplete="new-password" autoFocus />{err && <Note tone="bad">{err}</Note>}<Btn type="submit" kind="primary" size="md" busy={busy}>{t({ ar: "احفظ كلمة المرور", en: "Save password" })}</Btn></form>}</AuthSheet>;
}
