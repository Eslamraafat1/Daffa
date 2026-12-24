import { useState } from "react";
import { auth } from "@/lib/auth";
import { SITE_URL } from "@/lib/config";
import { authError } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { Cell, Form } from "@/ui/form";
import { Btn } from "@/ui/press";
import { goBack, Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function Forgot() {
  const { t, lang } = useI18n(), [email, setEmail] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [sent, setSent] = useState(false);
  async function send() { if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t("اكتب بريدًا صحيحًا.", "Enter a valid email address.")); setBusy(true); const r = await auth.requestPasswordReset({ email: email.trim().toLowerCase(), redirectTo: `${SITE_URL}/${lang}/reset-password` }).catch(() => ({ error: { status: 0 } })); setBusy(false); if (r.error) setError(authError(r.error)); else setSent(true); }
  return (
    <Screen copy="carbon" title={t("كلمة مرور جديدة", "A new password")} head={<T size={17}>{sent ? t("إن كان لهذا البريد حساب، فالرابط في طريقه إليه. صالح لساعة.", "If this email has an account, the link is on its way. It works for one hour.") : t("نرسل رابطًا إلى بريدك لتختارها.", "We'll email you a link to choose it.")}</T>}>
      {sent ? <Btn label={t("ارجع للدخول", "Back to sign in")} onPress={goBack} /> : <><Form><Cell label={t("البريد الإلكتروني", "Email")} value={email} onChangeText={(v) => { setEmail(v); setError(null); }} error={error} ltr keyboardType="email-address" autoCapitalize="none" autoComplete="email" onSubmitEditing={() => void send()} /></Form><Btn label={t("أرسل الرابط", "Send the link")} busy={busy} onPress={() => void send()} /></>}
    </Screen>
  );
}
