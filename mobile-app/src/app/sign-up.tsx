import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { RolePick, type Side } from "@/features/role-pick";
import { auth } from "@/lib/auth";
import { authError, errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { prefs } from "@/lib/prefs";
import { queryClient } from "@/lib/query";
import { Cell, Form } from "@/ui/form";
import { Btn, Tap } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function SignUp() {
  const { t, lang } = useI18n(), [side, setSide] = useState<Side>("merchant"), [name, setName] = useState(""), [email, setEmail] = useState(""), [password, setPassword] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<Record<string, string>>({});
  async function submit() {
    const e: Record<string, string> = {}; if (name.trim().length < 2) e.name = t("اكتب اسمك.", "Enter your name."); if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = t("اكتب بريدًا صحيحًا.", "Enter a valid email address."); if (password.length < 8) e.password = t("8 أحرف على الأقل.", "At least 8 characters.");
    setError(e); if (Object.keys(e).length) return;
    setBusy(true);
    try { const r = await auth.signUp.email({ name: name.trim(), email: email.trim().toLowerCase(), password, locale: lang } as Parameters<typeof auth.signUp.email>[0]); if (r.error) { setError({ form: authError(r.error) }); return; } prefs.set({ onboarded: true }); await queryClient.invalidateQueries({ queryKey: ["me"] }); router.dismissTo({ pathname: "/setup", params: { side } }); } catch (x) { setError({ form: errorText(x) }); } finally { setBusy(false); }
  }
  return (
    <Screen copy="carbon" title={t("حساب جديد", "New account")} head={<T kind="title" size={29}>{t("ما الذي يأتي بك؟", "What brings you here?")}</T>}>
      <RolePick value={side} onChange={setSide} />
      <Form>
        <Cell label={t("اسمك", "Your name")} value={name} onChangeText={setName} error={error.name} autoComplete="name" textContentType="name" />
        <Cell label={t("البريد الإلكتروني", "Email")} value={email} onChangeText={setEmail} error={error.email} ltr keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="username" />
        <Cell label={t("كلمة المرور", "Password")} value={password} onChangeText={setPassword} error={error.password} ltr secureTextEntry autoCapitalize="none" autoComplete="new-password" textContentType="newPassword" onSubmitEditing={() => void submit()} />
      </Form>
      {error.form ? <T tone="bad" weight="mid" accessibilityLiveRegion="assertive">{error.form}</T> : null}
      <Btn label={side === "merchant" ? t("أنشئ حساب التاجر", "Create merchant account") : t("ابدأ طلب الانضمام", "Start my application")} busy={busy} onPress={() => void submit()} />
      <View style={{ flexDirection: "row", flexWrap: "wrap", alignItems: "center", columnGap: 6 }}><T kind="small">{t("بإنشاء الحساب توافق على", "By creating an account you accept the")}</T><Tap onPress={() => router.push("/legal/terms")}><T kind="small" weight="bold" tone="carbon">{t("الشروط", "terms")}</T></Tap><T kind="small">{t("و", "and")}</T><Tap onPress={() => router.push("/legal/privacy")}><T kind="small" weight="bold" tone="carbon">{t("سياسة الخصوصية", "privacy policy")}</T></Tap></View>
    </Screen>
  );
}
