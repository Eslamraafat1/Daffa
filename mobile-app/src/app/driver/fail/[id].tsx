import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { FAIL_REASONS, type FailReason } from "@/contract";
import { useOrder } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { ApiFail } from "@/lib/fail";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { spot } from "@/location/spot";
import { discardJob, jobById, move } from "@/queue";
import { Cell, Form } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export default function Fail() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t, pick } = useI18n(), { c } = useTheme(), o = useOrder(id).order, [reason, setReason] = useState<FailReason | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false);
  async function send() {
    if (!o || !reason) return; setBusy(true); const r = await move(o, { to: "delivery_failed", reason, ...(note.trim() ? { note: note.trim() } : {}), ...(await spot()) }); setBusy(false);
    if (r.outcome === "rejected") { const e = jobById(r.id)?.error; await discardJob(r.id); toast(errorText(new ApiFail(409, e?.code ?? "illegal_transition", "")), true); return; }
    toast(t("سجّلنا المحاولة. احتفظ بالطرد حتى يقرر التاجر.", "Attempt recorded. Keep the parcel until the merchant decides.")); router.dismissTo("/driver/route");
  }
  return (
    <Screen title={t("تعذّر التسليم", "Couldn't deliver")} head={<T kind="title">{t("ماذا حدث؟", "What happened?")}</T>} foot={<Btn label={t("سجّل المحاولة", "Record the attempt")} busy={busy} disabled={!reason} onPress={() => void send()} />}>
      <Paper>{(Object.keys(FAIL_REASONS) as FailReason[]).map((k, i) => { const on = k === reason; return <Pressable key={k} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { feel.tap(); setReason(k); }} style={{ minHeight: 62, paddingHorizontal: 16, flexDirection: "row", alignItems: "center", gap: 14, borderTopWidth: i ? 1 : 0, borderColor: c.line, backgroundColor: on ? c.ink : "transparent" }}><T size={17} weight={on ? "bold" : "mid"} style={{ flex: 1, color: on ? c.bg : c.ink }}>{pick(FAIL_REASONS[k])}</T>{on ? <Icon name="check" color={c.bg} weight={3} /> : null}</Pressable>; })}</Paper>
      <Form><Cell label={t("ملاحظة للتاجر (اختياري)", "Note for the merchant (optional)")} value={note} onChangeText={setNote} multiline maxLength={400} /></Form>
      <View style={{ flexDirection: "row", gap: 10 }}><Icon name="phone" size={18} tone="inkMuted" /><T kind="small" style={{ flex: 1 }}>{t("اتصل مرتين على الأقل قبل أن تسجّل عدم الرد.", "Call at least twice before recording no answer.")}</T></View>
    </Screen>
  );
}
