import { useMemo, useState } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Svg, { Path } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { useI18n } from "@/lib/i18n";
import { Tap } from "./press";
import { T } from "./text";
import { Paper, useTheme } from "./theme";

/** Signatures are stored on a fixed 320×160 sheet, so they redraw the same on any screen. */
export const SIGN_W = 320, SIGN_H = 160;
export function SignaturePad({ path, onChange, onActive }: { path: string; onChange: (path: string) => void; onActive: (on: boolean) => void }) {
  const { c } = useTheme(), { t } = useI18n(), [w, setW] = useState(1), [live, setLive] = useState(""), k = SIGN_W / w;
  const pan = useMemo(() => {
    let d = ""; const at = (x: number, y: number) => `${(Math.min(Math.max(x, 0), w) * k).toFixed(1)} ${(Math.min(Math.max(y * k, 0), SIGN_H)).toFixed(1)}`;
    const start = (x: number, y: number) => { d = `M${at(x, y)} l.1 0`; setLive(d); onActive(true); }, go = (x: number, y: number) => { d += ` L${at(x, y)}`; setLive(d); }, end = () => { onChange(`${path}${path ? " " : ""}${d}`.slice(0, 58_000)); setLive(""); onActive(false); };
    return Gesture.Pan().minDistance(0).shouldCancelWhenOutside(false).onBegin((e) => { scheduleOnRN(start, e.x, e.y); }).onUpdate((e) => { scheduleOnRN(go, e.x, e.y); }).onFinalize(() => { scheduleOnRN(end); });
  }, [k, w, path, onChange, onActive]);
  return (
    <View style={{ gap: 6 }}>
      <Paper style={{ borderWidth: 1.5, borderColor: c.line, overflow: "hidden" }}>
        <GestureDetector gesture={pan}><View onLayout={(e) => setW(e.nativeEvent.layout.width || 1)} accessible accessibilityLabel={t("مساحة توقيع المستلم. إن تعذّر التوقيع استخدم رمزًا أو صورة.", "Recipient's signature area. If signing isn't possible, use a code or a photo.")} style={{ aspectRatio: SIGN_W / SIGN_H, justifyContent: "flex-end" }}>
          <View style={{ position: "absolute", start: 20, end: 20, bottom: 34, borderBottomWidth: 1.5, borderColor: c.line, borderStyle: "dashed" }} />
          <Svg width="100%" height="100%" viewBox={`0 0 ${SIGN_W} ${SIGN_H}`} style={{ position: "absolute" }}><Path d={`${path} ${live}`.trim() || "M0 0"} stroke={c.carbon} strokeWidth={3.2} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg>
          {path || live ? null : <T kind="small" center style={{ paddingBottom: 8 }}>{t("يوقّع المستلم هنا بإصبعه", "The recipient signs here with a finger")}</T>}
        </View></GestureDetector>
      </Paper>
      {path ? <Tap onPress={() => onChange("")} style={{ alignSelf: "flex-start", minHeight: 44, justifyContent: "center" }}><T weight="bold" tone="carbon">{t("امسح وأعد التوقيع", "Clear and sign again")}</T></Tap> : null}
    </View>
  );
}
