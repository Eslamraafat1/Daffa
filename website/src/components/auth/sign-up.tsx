"use client";
import { useMemo, useState } from "react";
import { z } from "zod";
import { brand } from "@/config/brand";
import { normalizePhone } from "@/contract";
import { Link } from "@/i18n/routing";
import { api, errText, useApi, type Country } from "@/lib/api";
import { auth, authText } from "@/lib/auth-client";
import { applyFields, both, Btn, Note, PhoneField, SelectField, TextField, useL, useZodForm } from "../portal";
import { AuthSheet } from "./sheet";

const account = { name: z.string().trim().min(2).max(80), email: z.email(), password: z.string().min(8).max(128) };
export const store = { storeName: z.string().trim().min(2).max(80), country: z.enum(brand.countries), phone: z.string().trim().min(1) };
export const phoneOk = [(v: { phone: string; country: (typeof brand.countries)[number] }) => !!normalizePhone(v.phone, v.country), { path: ["phone"], message: both("رقم الجوال غير صحيح لهذا البلد", "That mobile number isn't valid in this country") }] as [(v: { phone: string; country: (typeof brand.countries)[number] }) => boolean, { path: string[]; message: string }];
export const useCountries = () => useApi<Country[]>("/countries", undefined, { staleTime: Infinity });
const merchantSchema = z.object({ ...account, ...store }).refine(...phoneOk), driverSchema = z.object(account);
const Terms = () => { const { t, l } = useL(); return <p className="text-[.95rem] text-muted">{t({ ar: "بإنشاء الحساب توافق على", en: "By creating an account you accept the" })} <Link href="/terms" className="link">{t({ ar: "الشروط", en: "terms" })}</Link> {l === "en" ? "and " : "و"}<Link href="/privacy" className="link">{t({ ar: "سياسة الخصوصية", en: "privacy policy" })}</Link>.</p>; };
const Have = () => { const { t } = useL(); return <p>{t({ ar: "لديك حساب؟", en: "Already have an account?" })} <Link href="/sign-in" className="link font-medium">{t({ ar: "ادخل", en: "Sign in" })}</Link></p>; };

/** Creates the login once, even if the step after it has to be repeated. */
function useAccount() {
  const { l } = useL(), [made, setMade] = useState(false), [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const run = async (v: { name: string; email: string; password: string }, then: () => Promise<void>, onApi?: (e: unknown) => boolean, onEmail?: (m: string) => void) => {
    setBusy(true); setErr(null);
    if (!made) { const r = await auth.signUp.email({ name: v.name, email: v.email, password: v.password, locale: l } as Parameters<typeof auth.signUp.email>[0]); if (r.error) { const m = authText(r.error, l); if (r.error.code?.startsWith("USER_ALREADY") && onEmail) onEmail(m); else setErr(m); setBusy(false); return; } setMade(true); }
    try { await then(); } catch (e) { if (!onApi?.(e)) setErr(errText(e, l)); setBusy(false); }
  };
  return { made, busy, err, run };
}
export function MerchantSignUp() {
  const { t, l } = useL(), cs = useCountries(), a = useAccount(), f = useZodForm(merchantSchema, { name: "", email: "", password: "", storeName: "", country: brand.homeCountry, phone: "" }), w = f.watch(), c = cs.data?.find((x) => x.code === w.country);
  return <AuthSheet wide line="merchant" title={{ ar: "أول بوليصة تحمل اسمك", en: "Your name on the first waybill" }} lead={{ ar: "افتح المتجر، ثم أنشئ أول شحنة في دقيقة.", en: "Open the store, then create your first order in a minute." }} seed={w.storeName + w.phone} foot={<Have />}
    slip={[{ k: { ar: "من", en: "From" }, v: w.storeName }, { k: { ar: "البلد", en: "Country" }, v: c ? (l === "en" ? c.nameEn : c.nameAr) : "" }, { k: { ar: "الجوال", en: "Mobile" }, v: w.phone, ltr: true }]}>
    <form noValidate className="space-y-5" onSubmit={(e) => void f.handleSubmit((v) => a.run(v, async () => { await api("POST", "/me/merchant", { body: { storeName: v.storeName, country: v.country, phone: v.phone } }); window.location.assign(`/${l}/merchant`); }, (x) => applyFields(f, x, l), (m) => f.setError("email", { message: m }, { shouldFocus: true })))(e)}>
      <TextField form={f} name="storeName" label={t({ ar: "اسم المتجر", en: "Store name" })} autoComplete="organization" /><div className="grid gap-5 sm:grid-cols-2"><SelectField form={f} name="country" label={t({ ar: "البلد", en: "Country" })} hint={t({ ar: "لا يتغيّر لاحقًا، فهو يحدّد العملة.", en: "This can't change later: it sets your currency." })} options={(cs.data ?? []).map((x) => ({ value: x.code, label: l === "en" ? x.nameEn : x.nameAr }))} /><PhoneField form={f} name="phone" label={t({ ar: "جوال المتجر", en: "Store mobile" })} dial={c?.dialCode} /></div>
      <div className="tear space-y-5 pt-6"><TextField form={f} name="name" label={t({ ar: "اسمك", en: "Your name" })} autoComplete="name" readOnly={a.made} /><div className="grid gap-5 sm:grid-cols-2"><TextField form={f} name="email" type="email" ltr label={t({ ar: "البريد الإلكتروني", en: "Email" })} autoComplete="email" readOnly={a.made} /><TextField form={f} name="password" type="password" ltr label={t({ ar: "كلمة المرور", en: "Password" })} hint={t({ ar: "8 أحرف على الأقل", en: "At least 8 characters" })} autoComplete="new-password" readOnly={a.made} /></div></div>
      {a.err && <Note tone="bad">{a.err}</Note>}<Btn type="submit" kind="primary" size="md" busy={a.busy}>{t({ ar: "افتح المتجر", en: "Open my store" })}</Btn><Terms />
    </form></AuthSheet>;
}
export function DriverSignUp() {
  const { t, l } = useL(), a = useAccount(), f = useZodForm(driverSchema, { name: "", email: "", password: "" }), w = f.watch();
  return <AuthSheet line="driver" title={{ ar: "اعمل بسيارتك", en: "Work with your own car" }} lead={{ ar: "أنشئ الحساب، ثم أكمل الطلب وارفع أربعة مستندات. نراجعها ويصلك الرد هنا.", en: "Create the account, then fill in the application and upload four documents. We review them and the answer arrives here." }} seed={w.name + w.email} foot={<Have />} slip={[{ k: { ar: "السائق", en: "Driver" }, v: w.name }]}>
    <form noValidate className="space-y-5" onSubmit={(e) => void f.handleSubmit((v) => a.run(v, async () => window.location.assign(`/${l}/welcome/driver`), undefined, (m) => f.setError("email", { message: m }, { shouldFocus: true })))(e)}><TextField form={f} name="name" label={t({ ar: "اسمك كما في الهوية", en: "Your name, as on your ID" })} autoComplete="name" /><TextField form={f} name="email" type="email" ltr label={t({ ar: "البريد الإلكتروني", en: "Email" })} autoComplete="email" /><TextField form={f} name="password" type="password" ltr label={t({ ar: "كلمة المرور", en: "Password" })} hint={t({ ar: "8 أحرف على الأقل", en: "At least 8 characters" })} autoComplete="new-password" />{a.err && <Note tone="bad">{a.err}</Note>}<Btn type="submit" kind="primary" size="md" busy={a.busy}>{t({ ar: "أنشئ الحساب وأكمل الطلب", en: "Create account and apply" })}</Btn><Terms /></form></AuthSheet>;
}
