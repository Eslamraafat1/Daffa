import { CameraView } from "expo-camera";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { OrderDTO } from "@/contract";
import { brand } from "@/contract/brand";
import { CameraGate } from "@/features/camera";
import { api } from "@/lib/api";
import { codeFrom } from "@/lib/code";
import { useMe, useOrder, useRoute } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { ApiFail, NetworkFail } from "@/lib/fail";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { spot } from "@/location/spot";
import { jobById, move } from "@/queue";
import { Cell, Form } from "@/ui/form";
import { toast } from "@/ui/overlay";
import { Btn, IconBtn } from "@/ui/press";
import { goBack } from "@/ui/screen";
import { T } from "@/ui/text";
import { Field, Lead } from "@/ui/theme";

/** Drivers scan to collect; merchants scan to open an order. Typing the code always works, for torn labels and dark stairwells. */
export default function Scan() {
  const { expect } = useLocalSearchParams<{ expect?: string }>(), { t } = useI18n(), at = useSafeAreaInsets(), { data: me } = useMe(), driver = me?.role === "driver", { route } = useRoute(driver), want = useOrder(expect ?? "").order, [typed, setTyped] = useState(""), [note, setNote] = useState<string | null>(null), [torch, setTorch] = useState(false), busy = useRef(false), last = useRef({ code: "", at: 0 });
  async function found(raw: string) {
    const code = codeFrom(raw); if (!code) { setNote(t("هذا ليس رمز شحنة من دفّة.", "That isn't a Daffa parcel code.")); feel.no(); return; }
    if (busy.current || (last.current.code === code && Date.now() - last.current.at < 3000)) return; busy.current = true; last.current = { code, at: Date.now() };
    try {
      if (!me) { feel.ok(); router.replace(`/track/${code}`); return; }
      if (!driver) { const o = await api<OrderDTO>("GET", `/orders/${code}`); feel.ok(); router.replace(`/order/${o.id}`); return; }
      // The phone already holds the route, so matching works in a basement. Ask the server only for something unknown.
      const known = [...(route?.stops.map((s) => s.order) ?? []), ...(want ? [want] : [])].find((o) => o.code === code), o = known ?? (await api<OrderDTO>("POST", "/driver/scan", { body: { code } }));
      if (expect && o.id !== expect) { feel.no(); setNote(t(`هذه شحنة ${o.recipientName}، وليست المطلوبة هنا.`, `This is ${o.recipientName}'s parcel, not the one for this stop.`)); return; }
      if (o.status !== "assigned") { router.replace(`/driver/stop/${o.id}`); return; }
      feel.ok(); const r = await move(o, { to: "picked_up", note: "Scanned at pickup", ...(await spot()) });
      if (r.outcome === "rejected") { setNote(errorText(new ApiFail(409, jobById(r.id)?.error?.code ?? "illegal_transition", ""))); return; }
      toast(r.outcome === "queued" ? t("استُلم. نرسله حين تعود الإشارة.", "Collected. We'll send it when the signal is back.") : t("استلمت الطرد", "Parcel collected")); if (router.canGoBack()) router.back(); else router.replace(`/driver/stop/${o.id}`);
    } catch (e) { feel.no(); setNote(e instanceof ApiFail && e.status === 404 ? t("لا توجد شحنة لك بهذا الرمز.", "You have no parcel with this code.") : e instanceof NetworkFail ? t("بلا إشارة، وهذه الشحنة ليست في مسارك المحفوظ.", "No signal, and this parcel isn't on your saved route.") : errorText(e)); } finally { busy.current = false; }
  }
  const manual = <View style={{ gap: 10 }}><Form><Cell label={t("أو اكتب الرمز", "Or type the code")} value={typed} onChangeText={(v) => { setTyped(v.toUpperCase()); setNote(null); }} ltr print autoCapitalize="characters" autoCorrect={false} placeholder={brand.trackingPrefix} onSubmitEditing={() => void found(typed)} after={<Btn small label={t("ابحث", "Find")} disabled={typed.trim().length < 6} onPress={() => void found(typed)} />} /></Form></View>;
  return (
    <Lead copy={driver ? "yellow" : me ? "pink" : "carbon"}>
      <CameraGate why={t("لقراءة باركود البوليصة. لا نحفظ أي صورة.", "To read the waybill's barcode. No picture is saved.")} onClose={goBack} fallback={<>{manual}{note ? <T weight="bold">{note}</T> : null}</>}>
        <View style={{ flex: 1, backgroundColor: "#070919" }}>
          <CameraView style={StyleSheet.absoluteFill} facing="back" enableTorch={torch} barcodeScannerSettings={{ barcodeTypes: ["code128", "qr"] }} onBarcodeScanned={(r) => void found(r.data)} />
          <Field style={{ paddingTop: at.top, paddingHorizontal: 8, flexDirection: "row", alignItems: "center" }}><IconBtn name="close" label={t("إغلاق", "Close")} onPress={goBack} /><T kind="head" style={{ flex: 1 }} numberOfLines={1}>{want ? t(`امسح طرد ${want.recipientName}`, `Scan ${want.recipientName}'s parcel`) : t("امسح البوليصة", "Scan the waybill")}</T><IconBtn name="torch" label={t("المصباح", "Torch")} onPress={() => setTorch(!torch)} /></Field>
          <View style={{ flex: 1, justifyContent: "center", padding: 24 }} pointerEvents="none"><Sight /></View>
          <Field style={{ padding: 20, paddingBottom: at.bottom + 20, gap: 10 }}>{note ? <T weight="bold" tone="bad" accessibilityLiveRegion="assertive">{note}</T> : <T weight="mid">{t("ضع الباركود داخل الإطار", "Hold the barcode inside the frame")}</T>}{manual}</Field>
        </View>
      </CameraGate>
    </Lead>
  );
}
function Sight() {
  const still = useReducedMotion(), y = useSharedValue(still ? 0.5 : 0); useEffect(() => { if (!still) y.set(withRepeat(withTiming(1, { duration: 1500 }), -1, true)); }, [y, still]);
  const bar = useAnimatedStyle(() => ({ top: `${8 + y.get() * 82}%` }));
  return <View style={{ aspectRatio: 1.7, borderWidth: 3, borderColor: "#FFFFFF", borderRadius: 3 }}><Animated.View style={[{ position: "absolute", start: 10, end: 10, height: 4, backgroundColor: "#FFD43B" }, bar]} /></View>;
}
