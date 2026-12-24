import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { brand } from "@/contract/brand";
import { codeFrom } from "@/lib/code";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { seen } from "@/lib/seen";
import { Cell, Form } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { Btn, Tap } from "@/ui/press";
import { Screen, Section } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export default function TrackForm() {
  const { t } = useI18n(), { c } = useTheme(), codes = seen.useValue((s) => s.codes), [v, setV] = useState(""), [bad, setBad] = useState<string | null>(null);
  const go = () => { const code = codeFrom(v); if (!code) { feel.no(); setBad(t(`الرمز يبدأ بـ ${brand.trackingPrefix} ويتكون من 12 خانة.`, `The code starts with ${brand.trackingPrefix} and has 12 characters.`)); return; } router.push(`/track/${code}`); };
  return (
    <Screen copy="carbon" title={t("تتبّع شحنة", "Track a parcel")} head={<View style={{ gap: 14, paddingBottom: 6 }}><T kind="hero">{t("أين طردي؟", "Where's my parcel?")}</T><Paper><Form><Cell label={t("رمز الشحنة", "Parcel code")} value={v} onChangeText={(x) => { setV(x.toUpperCase()); setBad(null); }} error={bad} ltr print autoCapitalize="characters" autoCorrect={false} placeholder={`${brand.trackingPrefix}••••••••••`} returnKeyType="search" onSubmitEditing={go} /></Form></Paper></View>}>
      <Btn icon="search" label={t("اعرض مكانه", "Show me")} disabled={v.length < 6} onPress={go} />
      <Btn kind="line" icon="scan" label={t("امسح الباركود", "Scan the barcode")} onPress={() => router.push("/scan")} />
      {codes.length ? <Section title={t("تابعتها من قبل", "You followed these")}><Paper>{codes.map((k, i) => <Tap key={k} onPress={() => router.push(`/track/${k}`)} style={{ minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 16, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><Icon name="parcel" /><View style={{ flex: 1 }}><Print size={24}>{k}</Print></View><Icon name="chevron" size={18} tone="inkMuted" /></Tap>)}</Paper></Section> : <T tone="inkMuted">{t("الرمز في الرسالة التي وصلتك من المتجر. لا تحتاج حسابًا.", "The code is in the message the shop sent you. You don't need an account.")}</T>}
    </Screen>
  );
}
