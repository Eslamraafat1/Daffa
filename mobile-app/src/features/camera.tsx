import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { Image } from "expo-image";
import { useRef, useState } from "react";
import { Linking, Modal, Platform, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { shrink } from "@/lib/photo";
import { Loader } from "@/ui/mark";
import { toast } from "@/ui/overlay";
import { Btn, IconBtn, Tap } from "@/ui/press";
import { T } from "@/ui/text";
import { Icon } from "@/ui/icon";
import { Field } from "@/ui/theme";

/** Explains why before the system asks, and never dead-ends: a refusal leads to settings or to the photo library. */
export function CameraGate({ why, onClose, children, fallback }: { why: string; onClose: () => void; children: React.ReactNode; fallback?: React.ReactNode }) {
  const [p, ask] = useCameraPermissions(), { t } = useI18n(), at = useSafeAreaInsets();
  if (p?.granted) return <>{children}</>;
  return (
    <Field copy="carbon" style={{ flex: 1, padding: 24, paddingTop: at.top + 8, paddingBottom: at.bottom + 20, gap: 14 }}>
      <View style={{ marginStart: -14 }}><IconBtn name="close" label={t("إغلاق", "Close")} onPress={onClose} /></View><View style={{ flex: 1 }} />
      <Icon name="camera" size={64} weight={1.4} /><T kind="title">{t("نحتاج الكاميرا هنا", "We need the camera here")}</T><T size={17}>{why}</T>
      {p && !p.canAskAgain ? (Platform.OS === "web" ? <T>{t("اسمح بالكاميرا من إعدادات المتصفح.", "Allow the camera in your browser's settings.")}</T> : <Btn label={t("افتح الإعدادات", "Open settings")} onPress={() => void Linking.openSettings()} />) : <Btn label={t("تابع", "Continue")} onPress={() => void ask()} />}
      {fallback}
    </Field>
  );
}
export type Shot = "document" | "portrait" | "parcel";
/** Takes one photo inside a printed frame, lets the person check it, and returns a small JPEG without location data. */
export function PhotoCapture({ shot, open, title, why, gallery, onClose, onPhoto }: { shot: Shot; open: boolean; title: string; why: string; gallery?: boolean; onClose: () => void; onPhoto: (uri: string) => Promise<void> | void }) {
  const cam = useRef<CameraView>(null), { t } = useI18n(), at = useSafeAreaInsets(), [pic, setPic] = useState<string | null>(null), [busy, setBusy] = useState(false), [torch, setTorch] = useState(false);
  const close = () => { setPic(null); setTorch(false); onClose(); };
  async function snap() { setBusy(true); try { const p = await cam.current?.takePictureAsync({ quality: 0.9, exif: false }); if (p) { feel.notch(); setPic(await shrink(p.uri, p.width, p.height)); } } catch { toast(t("لم تُلتقط الصورة. حاول مجددًا.", "The photo wasn't taken. Try again."), true); } finally { setBusy(false); } }
  async function choose() { const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 1, exif: false }); const a = r.assets?.[0]; if (a) setPic(await shrink(a.uri, a.width, a.height)); }
  async function use() { if (!pic) return; setBusy(true); try { await onPhoto(pic); close(); } finally { setBusy(false); } }
  const fromLibrary = gallery ? <Btn kind="line" icon="image" label={t("اختر من الصور", "Choose from photos")} onPress={() => void choose()} /> : null;
  return (
    <Modal visible={open} animationType="slide" onRequestClose={close} statusBarTranslucent navigationBarTranslucent>
      {pic ? (
        <Field copy="carbon" style={{ flex: 1, paddingTop: at.top + 8, paddingBottom: at.bottom + 16, paddingHorizontal: 20, gap: 14 }}>
          <T kind="title" size={24}>{t("هل الصورة واضحة؟", "Is the photo clear?")}</T><Image source={{ uri: pic }} style={{ flex: 1, borderRadius: 3 }} contentFit="contain" accessibilityLabel={title} />
          <Btn label={t("استخدم الصورة", "Use this photo")} busy={busy} onPress={() => void use()} /><Btn kind="bare" label={t("أعد التصوير", "Take it again")} disabled={busy} onPress={() => setPic(null)} />
        </Field>
      ) : (
        <CameraGate why={why} onClose={close} fallback={fromLibrary}>
          <View style={{ flex: 1, backgroundColor: "#070919" }}>
            <CameraView ref={cam} style={StyleSheet.absoluteFill} facing={shot === "portrait" ? "front" : "back"} enableTorch={torch} />
            <Field copy="carbon" style={{ paddingTop: at.top, paddingHorizontal: 8, flexDirection: "row", alignItems: "center" }}><IconBtn name="close" label={t("إغلاق", "Close")} onPress={close} /><T kind="head" style={{ flex: 1 }}>{title}</T>{shot === "portrait" ? null : <IconBtn name="torch" label={t("المصباح", "Torch")} onPress={() => setTorch(!torch)} />}</Field>
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }} pointerEvents="none"><View style={[st.frame, shot === "document" ? { width: "100%", aspectRatio: 1.586 } : shot === "portrait" ? { width: "72%", aspectRatio: 0.8 } : { width: "100%", flex: 1 }]} /></View>
            <Field copy="carbon" style={{ paddingBottom: at.bottom + 14, paddingTop: 14, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 26 }}>
              {gallery ? <IconBtn name="image" label={t("اختر من الصور", "Choose from photos")} onPress={() => void choose()} /> : <View style={{ width: 46 }} />}
              <Tap onPress={() => void snap()} disabled={busy} accessibilityLabel={t("التقط", "Take photo")} style={st.shutter}>{busy ? <Loader size={30} /> : <View style={{ width: 52, height: 52, backgroundColor: "#2536D9", borderRadius: 3 }} />}</Tap><View style={{ width: 46 }} />
            </Field>
          </View>
        </CameraGate>
      )}
    </Modal>
  );
}
const st = StyleSheet.create({ frame: { borderWidth: 3, borderColor: "#FFFFFF", borderRadius: 3, borderStyle: "dashed" }, shutter: { width: 76, height: 76, backgroundColor: "#FFFFFF", borderRadius: 3, alignItems: "center", justifyContent: "center" } });
