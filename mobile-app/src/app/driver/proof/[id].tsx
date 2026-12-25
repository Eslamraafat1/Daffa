import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatMoney, toLatinDigits, type MoveInput } from "@/contract";
import { PhotoCapture } from "@/features/camera";
import { useOnline } from "@/features/sync-strip";
import { useOrder, useRoute } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { ApiFail } from "@/lib/fail";
import { feel } from "@/lib/feel";
import { iso, useI18n } from "@/lib/i18n";
import { keepFile } from "@/lib/keep-file";
import { spot } from "@/location/spot";
import { discardJob, jobById, move } from "@/queue";
import { Cell, Edges, Form, Tick } from "@/ui/form";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { SignaturePad } from "@/ui/signature";
import { Stamp } from "@/ui/stamp";
import { Amount } from "@/ui/amount";
import { T } from "@/ui/text";
import { Field, Paper, useTheme } from "@/ui/theme";

type Way = "code" | "photo" | "signature";
export default function Proof() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t, lang } = useI18n(), { c } = useTheme(), o = useOrder(id).order, online = useOnline(), [way, setWay] = useState<Way>("code"), [code, setCode] = useState(""), [photo, setPhoto] = useState<string | null>(null), [sign, setSign] = useState(""), [who, setWho] = useState(""), [cash, setCash] = useState(false), [cam, setCam] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState<string | null>(null), [done, setDone] = useState<"done" | "queued" | null>(null), [still, setStill] = useState(false);
  const active = useCallback((on: boolean) => setStill(on), []);
  if (done && o) return <Delivered pay={o.driverPayoutMinor ? iso(formatMoney(o.driverPayoutMinor, o.currency, lang)) : null} queued={done === "queued"} />;
  if (!o) return <Screen title={t("إثبات التسليم", "Proof of delivery")}><T>{t("لم نجد هذه الشحنة.", "We couldn't find this parcel.")}</T></Screen>;
  const cod = o.codMinor > 0, proved = way === "code" ? code.length === 4 : way === "photo" ? !!photo : sign.length > 30, ready = proved && (!cod || cash);
  async function submit() {
    if (!o) return; setBusy(true); setError(null);
    const body: MoveInput = { to: "delivered", ...(way === "code" ? { proof: { type: "code", code } } : way === "signature" ? { proof: { type: "signature", svgPath: sign } } : {}), ...(who.trim() ? { recipientName: who.trim() } : {}), ...(cod ? { cashCollectedMinor: o.codMinor } : {}), ...(await spot()) };
    const r = await move(o, body, way === "photo" ? (photo ?? undefined) : undefined); setBusy(false);
    if (r.outcome !== "rejected") { setDone(r.outcome); return; }
    // The driver is standing at the door: show the reason, drop the refused attempt and let them try again.
    const e = jobById(r.id)?.error; await discardJob(r.id); feel.no(); setCode(""); setError(errorText(new ApiFail(422, e?.code ?? "invalid", "", e?.fields)));
  }
  return (
    <Screen scroll title={t("سلّم الطرد", "Hand over the parcel")} head={<View><T kind="title">{o.recipientName}</T>{cod ? <View style={{ marginTop: 4 }}><T weight="mid" tone="inkMuted">{t("خذ منه أولًا", "Take first")}</T><Amount size={44}>{iso(formatMoney(o.codMinor, o.currency, lang))}</Amount></View> : <T weight="mid">{t("مدفوع مسبقًا، لا تحصّل شيئًا", "Prepaid, collect nothing")}</T>}</View>}
      foot={<>{error ? <T tone="bad" weight="bold" accessibilityLiveRegion="assertive">{error}</T> : null}<Btn icon="check" label={t("اختم التسليم", "Stamp it delivered")} busy={busy} disabled={!ready} onPress={() => void submit()} /></>}>
      {cod ? <Paper style={{ paddingHorizontal: 14, borderWidth: 2, borderColor: cash ? c.ok : c.ink }}><Tick checked={cash} onChange={setCash} label={t(`قبضت ${iso(formatMoney(o.codMinor, o.currency, lang))} كاملة`, `I have the full ${formatMoney(o.codMinor, o.currency, lang)}`)} /></Paper> : null}
      <Edges value={way} onChange={(v) => { setWay(v); setError(null); }} options={[{ value: "code", label: t("رمز", "Code") }, { value: "photo", label: t("صورة", "Photo") }, { value: "signature", label: t("توقيع", "Signature") }]} />
      <View pointerEvents={busy ? "none" : "auto"} style={{ gap: 14 }}>
        {way === "code" ? <><Form><Cell label={t("رمز التسليم من المستلم", "The recipient's delivery code")} value={code} onChangeText={(v) => { setCode(toLatinDigits(v).replace(/\D/g, "").slice(0, 4)); setError(null); }} ltr print keyboardType="number-pad" maxLength={4} placeholder="0000" /></Form><T kind="small">{online ? t("وصله في رسالة عند خروج الشحنة: أربعة أرقام.", "It reached them by text when the parcel left: four digits.") : t("بلا إشارة الآن، فلن نتحقق من الرمز إلا لاحقًا. الصورة أو التوقيع أضمن.", "No signal, so the code can only be checked later. A photo or signature is safer.")}</T></> : null}
        {way === "photo" ? <>{photo ? <Image source={{ uri: photo }} style={{ width: "100%", aspectRatio: 1.4, borderRadius: 3 }} contentFit="cover" accessibilityLabel={t("صورة التسليم", "Delivery photo")} /> : null}<Btn kind={photo ? "line" : "main"} icon="camera" label={photo ? t("صورة أخرى", "Another photo") : t("صوّر الطرد عند الباب", "Photograph the parcel at the door")} onPress={() => setCam(true)} /><T kind="small">{t("صوّر الطرد والباب، بلا وجوه.", "Show the parcel and the door, no faces.")}</T></> : null}
        {way === "signature" ? <SignaturePad path={sign} onChange={setSign} onActive={active} /> : null}
        <Form><Cell label={t("من استلم؟ (اختياري)", "Who received it? (optional)")} value={who} onChangeText={setWho} editable={!still} placeholder={o.recipientName} /></Form>
      </View>
      <PhotoCapture open={cam} onClose={() => setCam(false)} shot="parcel" title={t("إثبات التسليم", "Proof of delivery")} why={t("لتصوير الطرد عند الباب. يراها التاجر ودفّة فقط.", "To photograph the parcel at the door. Only the merchant and Daffa see it.")} onPhoto={async (uri) => setPhoto(await keepFile(uri))} />
    </Screen>
  );
}
function Delivered({ pay, queued }: { pay: string | null; queued: boolean }) {
  const { t } = useI18n(), at = useSafeAreaInsets(), next = useRoute().route?.stops[0];
  return (
    <Field copy="yellow" style={{ flex: 1, paddingTop: at.top + 20, paddingBottom: at.bottom + 18, paddingHorizontal: 24 }}>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", gap: 34 }}>
        <Stamp text={t("تم التسليم", "Delivered")} size={46} delay={220} onHit={feel.ok} />
        {pay ? <View><T center weight="mid" tone="inkMuted">{t("أُضيف إلى أرباحك", "Added to your earnings")}</T><Amount size={44} center>{pay}</Amount></View> : null}
        {queued ? <T center weight="mid">{t("محفوظ على هاتفك. نرسله بالترتيب حين تعود الإشارة.", "Saved on your phone. It will be sent in order when the signal is back.")}</T> : null}
      </ScrollView>
      <View style={{ gap: 8 }}>{next ? <Btn label={t(`المحطة التالية: ${next.kind === "pickup" ? next.order.pickupLabel : next.order.recipientName}`, `Next stop: ${next.kind === "pickup" ? next.order.pickupLabel : next.order.recipientName}`)} onPress={() => router.dismissTo(`/driver/stop/${next.order.id}`)} /> : null}<Btn kind={next ? "bare" : "main"} label={t("ارجع إلى المسار", "Back to the route")} onPress={() => router.dismissTo("/driver/route")} /></View>
    </Field>
  );
}
