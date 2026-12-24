"use client";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { z } from "zod";
import { brand } from "@/config/brand";
import { normalizePhone, type Me } from "@/contract";
import { Link } from "@/i18n/routing";
import { api, errText, useApi, type Country } from "@/lib/api";
import { auth, authText, type AuthErr } from "@/lib/auth-client";
import { landing } from "@/lib/home";
import { both, Btn, Field, Note, PhoneField, phone as show, SelectField, Tabs, TextField, useL, useZodForm } from "../portal";
import { AuthSheet } from "./sheet";

/** A full page load, so the server starts the next page with the new session. */
export function useEnter() { const { l } = useL(), next = useSearchParams().get("next"); return async () => { window.location.assign(`/${l}${landing(await api<Me>("GET", "/me"), next)}`); }; }
const emailSchema = z.object({ email: z.email(), password: z.string().min(1) });
const DEMO = process.env.NODE_ENV === "production" ? null : { password: "Daffa-demo-2026", who: [["merchant", { ar: "متجر", en: "Store" }], ["dispatch", { ar: "موزّع", en: "Dispatcher" }], ["finance", { ar: "مالية", en: "Finance" }], ["admin", { ar: "مدير", en: "Admin" }], ["driver", { ar: "سائق", en: "Driver" }], ["applicant", { ar: "متقدّم", en: "Applicant" }]] as const };

export function SignIn() {
  const { t } = useL(), [tab, set] = useState<"email" | "phone">("email"), [seen, setSeen] = useState("");
  return <AuthSheet line="daffa" title={{ ar: "ادخل إلى شحناتك", en: "Back to your parcels" }} lead={{ ar: "بوابة المتاجر، وفريق دفّة، والسائقين.", en: "One door for stores, drivers and the Daffa team." }} seed={seen} slip={[{ k: { ar: "المستلم", en: "Deliver to" }, v: seen, ltr: true }]}
    foot={<p>{t({ ar: "ليس لديك حساب؟", en: "No account yet?" })} <Link href="/sign-up" className="link font-medium">{t({ ar: "افتح متجرًا", en: "Open a store" })}</Link> {t({ ar: "أو", en: "or" })} <Link href="/sign-up/driver" className="link font-medium">{t({ ar: "قدّم للعمل سائقًا", en: "apply to drive" })}</Link></p>}>
    <Tabs className="mb-6" label={t({ ar: "طريقة الدخول", en: "Way to sign in" })} value={tab} onChange={(v) => { set(v); setSeen(""); }} tabs={[{ id: "email", label: t({ ar: "البريد", en: "Email" }) }, { id: "phone", label: t({ ar: "رمز على الجوال", en: "Code by text" }) }]} />
    {tab === "email" ? <ByEmail seen={setSeen} /> : <ByPhone seen={setSeen} />}
  </AuthSheet>;
}
function ByEmail({ seen }: { seen: (v: string) => void }) {
  const { t, l } = useL(), enter = useEnter(), f = useZodForm(emailSchema, { email: "", password: "" }), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), email = f.watch("email");
  useEffect(() => seen(email), [email, seen]);
  const go = async (v: { email: string; password: string }) => { setBusy(true); setErr(null); const r = await auth.signIn.email(v); if (r.error) { setErr(authText(r.error, l)); setBusy(false); return; } await enter().catch((e) => { setErr(errText(e, l)); setBusy(false); }); };
  return <form noValidate className="space-y-5" onSubmit={(e) => void f.handleSubmit(go)(e)}>
    <TextField form={f} name="email" type="email" ltr label={t({ ar: "البريد الإلكتروني", en: "Email" })} autoComplete="username" /><TextField form={f} name="password" type="password" ltr label={t({ ar: "كلمة المرور", en: "Password" })} autoComplete="current-password" />
    {err && <Note tone="bad">{err}</Note>}<div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Btn type="submit" kind="primary" size="md" busy={busy}>{t({ ar: "ادخل", en: "Sign in" })}</Btn><Link href="/forgot-password" className="link">{t({ ar: "نسيت كلمة المرور", en: "Forgot your password?" })}</Link></div>
    {DEMO && <div className="tear pt-4"><p className="mb-2 text-[.95rem] text-muted">{t({ ar: "حسابات تجريبية، تظهر في التطوير فقط", en: "Demo accounts, shown in development only" })}</p><div className="flex flex-wrap gap-2">{DEMO.who.map(([id, name]) => <Btn key={id} disabled={busy} onClick={() => { const v = { email: `${id}@demo.${brand.domain}`, password: DEMO.password }; f.reset(v); void go(v); }}>{t(name)}</Btn>)}</div></div>}
  </form>;
}
function ByPhone({ seen }: { seen: (v: string) => void }) {
  const { t, l } = useL(), enter = useEnter(), cs = useApi<Country[]>("/countries", undefined, { staleTime: Infinity }), [to, setTo] = useState<string | null>(null), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null), [wait, setWait] = useState(0);
  const schema = useMemo(() => z.object({ country: z.enum(brand.countries), phone: z.string().trim().min(1) }).refine((v) => !!normalizePhone(v.phone, v.country), { path: ["phone"], message: both("رقم الجوال غير صحيح", "That mobile number isn't valid") }), []), f = useZodForm(schema, { country: brand.homeCountry, phone: "" }), country = cs.data?.find((c) => c.code === f.watch("country")), typed = f.watch("phone");
  useEffect(() => seen(typed), [typed, seen]);
  useEffect(() => { if (wait <= 0) return; const id = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(id); }, [wait]);
  const fail = (e: AuthErr) => { setErr(authText(e, l)); setBusy(false); };
  const send = async (p: string) => { setBusy(true); setErr(null); const r = await auth.phoneNumber.sendOtp({ phoneNumber: p }); if (r.error) return fail(r.error); setBusy(false); setTo(p); setCode(""); setWait(45); };
  const verify = async (c: string) => { if (busy) return; setBusy(true); setErr(null); const r = await auth.phoneNumber.verify({ phoneNumber: to!, code: c }); if (r.error) { setCode(""); return fail(r.error); } await enter().catch((e) => { setErr(errText(e, l)); setBusy(false); }); };
  if (!to) return <form noValidate className="space-y-5" onSubmit={(e) => void f.handleSubmit((v) => send(normalizePhone(v.phone, v.country)!))(e)}><SelectField form={f} name="country" label={t({ ar: "البلد", en: "Country" })} options={(cs.data ?? []).map((c) => ({ value: c.code, label: l === "en" ? c.nameEn : c.nameAr }))} /><PhoneField form={f} name="phone" label={t({ ar: "رقم الجوال", en: "Mobile number" })} dial={country?.dialCode} />{err && <Note tone="bad">{err}</Note>}<Btn type="submit" kind="primary" size="md" busy={busy}>{t({ ar: "أرسل الرمز", en: "Send code" })}</Btn></form>;
  return <form noValidate className="space-y-5" onSubmit={(e) => { e.preventDefault(); if (code.length === 6) void verify(code); }}><p>{t({ ar: "أرسلنا رمزًا من 6 أرقام إلى", en: "We sent a 6-digit code to" })} <bdi dir="ltr" className="font-semibold">{show(to)}</bdi></p>
    <Field label={t({ ar: "الرمز", en: "Code" })} error={err ?? undefined}>{(a) => <input {...a} dir="ltr" className="field otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus value={code} onChange={(e) => { const c = e.target.value.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/\D/g, ""); setCode(c); if (c.length === 6) void verify(c); }} />}</Field>
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3"><Btn type="submit" kind="primary" size="md" busy={busy} disabled={code.length < 6}>{t({ ar: "ادخل", en: "Sign in" })}</Btn><Btn kind="quiet" disabled={wait > 0 || busy} onClick={() => void send(to)}>{wait > 0 ? t({ ar: `رمز جديد بعد ${wait} ث`, en: `New code in ${wait}s` }) : t({ ar: "أرسل رمزًا جديدًا", en: "Send a new code" })}</Btn><Btn kind="quiet" onClick={() => { setTo(null); setErr(null); }}>{t({ ar: "غيّر الرقم", en: "Change number" })}</Btn></div></form>;
}
