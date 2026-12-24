import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { normalizePhone } from "@/contract";
import { brand } from "@/contract/brand";
import { CountryPick } from "@/features/country";
import { enter } from "@/features/session";
import { LangToggle } from "@/features/toggles";
import { auth } from "@/lib/auth";
import { authError, errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { Cell, Edges, Form } from "@/ui/form";
import { Mark } from "@/ui/mark";
import { Btn, Tap } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
import type { Country } from "@/lib/data";

export default function SignIn() {
  const { t, pick } = useI18n(), [by, setBy] = useState<"email" | "phone">("email"), [email, setEmail] = useState(""), [password, setPassword] = useState(""), [country, setCountry] = useState<Country["code"]>(brand.homeCountry), [phone, setPhone] = useState(""), [show, setShow] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null);
  async function submit() {
    setError(null);
    if (by === "phone") {
      const e164 = normalizePhone(phone, country); if (!e164) return setError(t("رقم الهاتف غير صحيح لهذه الدولة.", "That number isn't valid for this country."));
      setBusy(true); const r = await auth.phoneNumber.sendOtp({ phoneNumber: e164 }).catch(() => ({ error: { status: 0 } })); setBusy(false);
      if (r.error) return setError(authError(r.error)); router.push({ pathname: "/otp", params: { phone: e164 } }); return;
    }
    if (!email.trim() || !password) return setError(t("اكتب بريدك وكلمة المرور.", "Enter your email and password."));
    setBusy(true);
    try { const r = await auth.signIn.email({ email: email.trim().toLowerCase(), password }); if (r.error) setError(authError(r.error)); else await enter(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  return (
    <Screen copy="carbon" back={false} title=" " head={
      <View style={{ gap: 14, paddingBottom: 14 }}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: -30 }}><View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Mark size={38} /><T kind="title" size={25}>{pick(brand.name)}</T></View><LangToggle /></View>
        <T kind="hero" size={34} accessibilityRole="header">{t("تسلّم الدفّة", "Take the helm")}</T>
      </View>}>
      <Edges value={by} onChange={(v) => { setBy(v); setError(null); }} options={[{ value: "email", label: t("بالبريد", "Email") }, { value: "phone", label: t("برمز على الهاتف", "Phone code") }]} />
      <Form>
        {by === "email" ? <>
          <Cell label={t("البريد الإلكتروني", "Email")} value={email} onChangeText={setEmail} ltr keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" returnKeyType="next" />
          <Cell label={t("كلمة المرور", "Password")} value={password} onChangeText={setPassword} ltr secureTextEntry={!show} autoCapitalize="none" autoComplete="current-password" textContentType="password" returnKeyType="go" onSubmitEditing={() => void submit()} after={<Tap onPress={() => setShow(!show)} style={{ minHeight: 34, justifyContent: "center" }}><T kind="small" weight="bold" tone="carbon">{show ? t("إخفاء", "Hide") : t("إظهار", "Show")}</T></Tap>} />
        </> : <>
          <CountryPick value={country} onChange={setCountry} />
          <Cell label={t("رقم الهاتف", "Phone number")} value={phone} onChangeText={setPhone} ltr keyboardType="phone-pad" autoComplete="tel" textContentType="telephoneNumber" returnKeyType="go" onSubmitEditing={() => void submit()} />
        </>}
      </Form>
      {error ? <T tone="bad" weight="mid" accessibilityLiveRegion="assertive">{error}</T> : null}
      <Btn label={by === "email" ? t("ادخل", "Sign in") : t("أرسل الرمز", "Send the code")} busy={busy} onPress={() => void submit()} />
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <Tap onPress={() => router.push("/sign-up")} style={{ minHeight: 44, justifyContent: "center" }}><T weight="bold" tone="carbon">{t("أنشئ حسابًا", "Create an account")}</T></Tap>
        {by === "email" ? <Tap onPress={() => router.push("/forgot")} style={{ minHeight: 44, justifyContent: "center" }}><T weight="mid" tone="inkMuted">{t("نسيت كلمة المرور", "Forgot password")}</T></Tap> : null}
      </View>
      <Btn kind="line" icon="search" label={t("تتبّع شحنة بلا حساب", "Track a parcel, no account")} onPress={() => router.push("/track")} />
    </Screen>
  );
}
