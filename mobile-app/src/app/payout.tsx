import { useMutation } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { useState } from "react";
import { normalizeIban, normalizePhone, type PayoutMethod, type PayoutMethodDTO } from "@/contract";
import { api } from "@/lib/api";
import { useMe, usePayoutMethod } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { Cell, Edges, Form } from "@/ui/form";
import { toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { goBack, Screen, State } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Lead, Paper } from "@/ui/theme";
/** The bank account or mobile wallet that Daffa pays into. Only its owner may see it in full or change it. */
export default function Payout() {
  const { t } = useI18n(), { data: me } = useMe(), q = usePayoutMethod(), d = q.data, country = me?.driver?.country ?? me?.merchant?.country ?? "EG";
  if (me === null) return <Redirect href="/" />;
  return <Lead copy={me?.role === "driver" ? "yellow" : "pink"}>{d?.canEdit ? <Edit now={d.method} country={country} /> : <Screen title={t("وجهة التحويل", "Payout destination")}><State q={q}>{d?.method ? <Paper style={{ padding: 16, gap: 4 }}><T weight="bold">{d.method.holderName}</T><T>{d.method.bankName ?? ""}</T><Print size={22}>{d.method.kind === "bank" ? d.method.iban : d.method.phone}</Print></Paper> : null}<T>{t("صاحب المتجر وحده يحددها أو يغيّرها.", "Only the store's owner can set or change it.")}</T></State></Screen>}</Lead>;
}
function Edit({ now, country }: { now: PayoutMethod | null; country: string }) {
  const { t } = useI18n(), [kind, setKind] = useState<PayoutMethod["kind"]>(now?.kind ?? "bank"), [f, setF] = useState({ holderName: now?.holderName ?? "", bankName: now?.bankName ?? "", iban: now?.kind === "bank" ? now.iban.replace(/(.{4})(?=.)/g, "$1 ") : "", phone: now?.kind === "wallet" ? now.phone : "" }), [bad, setBad] = useState<Record<string, string>>({});
  const set = (p: Partial<typeof f>) => { setF((x) => ({ ...x, ...p })); setBad({}); };
  const save = useMutation({ mutationFn: () => api<PayoutMethodDTO>("PUT", "/me/payout-method", { body: kind === "bank" ? { kind, holderName: f.holderName.trim(), bankName: f.bankName.trim(), iban: f.iban } : { kind, holderName: f.holderName.trim(), ...(f.bankName.trim() ? { bankName: f.bankName.trim() } : {}), phone: f.phone } }), onSuccess: (d) => { feel.ok(); queryClient.setQueryData(["payout-method"], d); toast(t("حُفظت وجهة التحويل", "Payout destination saved")); goBack(); } });
  const submit = () => { const e: Record<string, string> = {}; if (f.holderName.trim().length < 2) e.holderName = t("اكتب الاسم كما في الحساب.", "Enter the name on the account."); if (kind === "bank" && f.bankName.trim().length < 2) e.bankName = t("اكتب اسم البنك.", "Enter the bank's name."); if (kind === "bank" && !normalizeIban(f.iban)) e.iban = t("الرقم غير صحيح. انسخه من تطبيق البنك كما هو.", "This IBAN isn't right. Copy it exactly from your bank's app."); if (kind === "wallet" && !normalizePhone(f.phone, country)) e.phone = t("رقم غير صحيح لهذه الدولة.", "Not a valid number for this country."); setBad(e); if (Object.keys(e).length) feel.no(); else save.mutate(); };
  return (
    <Screen title={t("وجهة التحويل", "Payout destination")} head={<T size={17}>{t("إلى أين نحوّل مستحقاتك؟", "Where should we send your money?")}</T>} foot={<>{save.error ? <T tone="bad" weight="mid">{errorText(save.error)}</T> : null}<Btn label={t("احفظ", "Save")} busy={save.isPending} onPress={submit} /></>}>
      <Edges value={kind} onChange={(k) => { setKind(k); setBad({}); }} options={[{ value: "bank", label: t("حساب بنكي", "Bank account") }, { value: "wallet", label: t("محفظة هاتف", "Mobile wallet") }]} />
      <Form>
        <Cell label={t("اسم صاحب الحساب", "Account holder")} value={f.holderName} onChangeText={(holderName) => set({ holderName })} error={bad.holderName} autoComplete="name" />
        <Cell label={kind === "bank" ? t("البنك", "Bank") : t("المحفظة (اختياري)", "Wallet provider (optional)")} value={f.bankName} onChangeText={(bankName) => set({ bankName })} error={bad.bankName} />
        {kind === "bank" ? <Cell label={t("رقم الآيبان", "IBAN")} value={f.iban} onChangeText={(v) => set({ iban: v.toUpperCase() })} error={bad.iban} ltr print autoCapitalize="characters" autoCorrect={false} autoComplete="off" /> : <Cell label={t("رقم المحفظة", "Wallet number")} value={f.phone} onChangeText={(phone) => set({ phone })} error={bad.phone} ltr print keyboardType="phone-pad" />}
      </Form>
      <T kind="small">{t("نبلغك فور أي تغيير هنا، حمايةً لمالك.", "We notify you about any change here, to protect your money.")}</T>
    </Screen>
  );
}
