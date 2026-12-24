import { useMutation } from "@tanstack/react-query";
import { Redirect } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { leave } from "@/features/session";
import { api } from "@/lib/api";
import { useMe } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { Cell, Form } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { goBack, Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function DeleteAccount() {
  const { t } = useI18n(), { data: me } = useMe(), [word, setWord] = useState(""), want = t("احذف", "DELETE"), same = word.trim().toUpperCase() === want;
  const go = useMutation({ mutationFn: () => api("DELETE", "/me"), onSuccess: async () => { await leave({ deleted: true }); toast(t("حُذف حسابك وبياناتك.", "Your account and data are deleted.")); } });
  if (me === null && !go.isPending && !go.isSuccess) return <Redirect href="/" />;
  const gone = me?.role === "driver" ? t("اسمك وهاتفك وبريدك، وصور مستنداتك، وسجل مواقعك، ولوحة مركبتك.", "Your name, phone and email, your document photos, location history and plate number.") : t("اسمك وهاتفك وبريدك، وبيانات متجرك ومفاتيح الربط.", "Your name, phone and email, your store details and integration keys.");
  const line = (icon: "trash" | "lock", text: string) => <View style={{ flexDirection: "row", gap: 12 }}><Icon name={icon} size={22} /><T style={{ flex: 1 }}>{text}</T></View>;
  return (
    <Screen copy="carbon" title={t("حذف الحساب", "Delete account")} head={<T kind="title">{t("هذا القرار نهائي", "This is permanent")}</T>} foot={<>{go.error ? <T tone="bad" weight="bold" accessibilityLiveRegion="assertive">{errorText(go.error)}</T> : null}<Btn kind="bad" label={t("احذف حسابي نهائيًا", "Delete my account for good")} disabled={!same} busy={go.isPending} onPress={() => go.mutate()} /><Btn kind="bare" label={t("احتفظ بالحساب", "Keep my account")} onPress={goBack} /></>}>
      {line("trash", t(`نحذف الآن: ${gone}`, `Deleted now: ${gone}`))}
      {line("lock", t("نحتفظ بسجلات الشحنات والمبالغ بلا اسمك، لأن القانون يلزمنا بحفظ الحسابات.", "Parcel and money records are kept without your name, because the law requires us to keep accounts."))}
      <T>{me?.role === "driver" ? t("سلّم الشحنات والنقد الذي معك أولًا.", "Hand over your parcels and cash first.") : t("أنهِ طلباتك المفتوحة أولًا، واسحب رصيدك.", "Finish your open orders and withdraw your balance first.")}</T>
      <Form><Cell label={t(`للتأكيد اكتب: ${want}`, `To confirm, type: ${want}`)} value={word} onChangeText={setWord} autoCapitalize="characters" autoCorrect={false} autoComplete="off" /></Form>
    </Screen>
  );
}
