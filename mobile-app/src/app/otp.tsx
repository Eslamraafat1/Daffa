import { Redirect, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Platform, Pressable, TextInput, View, type TextInputInstance, type TextStyle } from "react-native";
import { toLatinDigits } from "@/contract";
import { enter } from "@/features/session";
import { auth } from "@/lib/auth";
import { authError, errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { iso, useI18n } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";

const N = 6, WAIT = 45;
/** One real text field under six printed boxes, so SMS autofill, paste and screen readers all work. */
export default function Otp() {
  const { phone } = useLocalSearchParams<{ phone: string }>(), { t } = useI18n(), { c } = useTheme(), ref = useRef<TextInputInstance>(null), [code, setCode] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [left, setLeft] = useState(WAIT);
  useEffect(() => { const i = setInterval(() => setLeft((s) => Math.max(0, s - 1)), 1000); return () => clearInterval(i); }, []);
  async function verify(v: string) {
    setBusy(true); setError(null);
    try { const r = await auth.phoneNumber.verify({ phoneNumber: phone, code: v }); if (r.error) { feel.no(); setError(authError(r.error)); setCode(""); ref.current?.focus(); } else { feel.ok(); await enter(); } } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  const type = (v: string) => { const d = toLatinDigits(v).replace(/\D/g, "").slice(0, N); setCode(d); setError(null); if (d.length === N && !busy) void verify(d); };
  async function again() { setError(null); const r = await auth.phoneNumber.sendOtp({ phoneNumber: phone }).catch(() => ({ error: { status: 0 } })); if (r.error) setError(authError(r.error)); else setLeft(WAIT); }
  if (!phone) return <Redirect href="/sign-in" />;
  return (
    <Screen copy="carbon" title={t("رمز الدخول", "Sign-in code")} head={<T size={17}>{t(`أرسلنا ${N} أرقام في رسالة إلى ${iso(phone)}`, `We texted ${N} digits to ${iso(phone)}`)}</T>}>
      <Pressable accessible={false} onPress={() => ref.current?.focus()}>
        <Paper style={{ flexDirection: "row", borderWidth: 1.5, borderColor: error ? c.bad : c.line, direction: "ltr" }}>
          {Array.from({ length: N }, (_, i) => <View key={i} style={{ flex: 1, height: 76, alignItems: "center", justifyContent: "center", borderRightWidth: i < N - 1 ? 1 : 0, borderColor: c.line, backgroundColor: i === code.length ? c.sunk : "transparent" }}><Print size={44} center maxFontSizeMultiplier={1}>{code[i] ?? ""}</Print></View>)}
        </Paper>
        <TextInput ref={ref} value={code} onChangeText={type} autoFocus editable={!busy} keyboardType="number-pad" inputMode="numeric" autoComplete={Platform.OS === "android" ? "sms-otp" : "one-time-code"} textContentType="oneTimeCode" maxLength={12} caretHidden accessibilityLabel={t("رمز من ستة أرقام", "Six-digit code")}
          style={[{ position: "absolute", top: 0, bottom: 0, start: 0, end: 0, opacity: 0.02, fontSize: 16 }, Platform.OS === "web" && ({ outlineStyle: "none" } as unknown as TextStyle)]} />
      </Pressable>
      {error ? <T tone="bad" weight="mid" accessibilityLiveRegion="assertive">{error}</T> : null}
      <Btn label={t("تحقّق وادخل", "Verify and sign in")} busy={busy} disabled={code.length < N} onPress={() => void verify(code)} />
      <Btn kind="bare" label={left ? t(`أعد الإرسال بعد ${left} ث`, `Send again in ${left} s`) : t("أرسل رمزًا جديدًا", "Send a new code")} disabled={left > 0} onPress={() => void again()} />
    </Screen>
  );
}
