import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, interpolateColor, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { Helm, Route } from "./mark";
import { T } from "./text";
import { useTheme } from "./theme";

const KNOB = 64, PAD = 5;
/** The helm itself is the switch: roll it across to take the wheel, roll it back to hand over. */
export function SlideOnline({ on, busy, onChange }: { on: boolean; busy: boolean; onChange: (on: boolean) => void }) {
  const { c } = useTheme(), { t, dir } = useI18n(), still = useReducedMotion(), [w, setW] = useState(0), span = Math.max(1, w - KNOB - PAD * 2), x = useSharedValue(on ? 1 : 0), from = useSharedValue(0), tick = useSharedValue(0);
  useEffect(() => { if (!busy) x.set(withTiming(on ? 1 : 0, { duration: still ? 0 : 320, easing: Easing.bezier(0.2, 0.8, 0.2, 1) })); }, [on, busy, x, still]);
  const commit = (next: boolean) => { if (next !== on) { feel.stamp(); onChange(next); } };
  const pan = Gesture.Pan().enabled(!busy).activeOffsetX([-8, 8]).failOffsetY([-18, 18])
    .onStart(() => { from.set(x.get()); })
    .onUpdate((e) => { const v = Math.min(1, Math.max(0, from.get() + (e.translationX * dir) / span)); x.set(v); const n = Math.floor(v * 8); if (n !== tick.get()) { tick.set(n); scheduleOnRN(feel.notch); } })
    .onEnd(() => { const next = on ? x.get() > 0.35 : x.get() > 0.65; x.set(withTiming(next ? 1 : 0, { duration: 180 })); scheduleOnRN(commit, next); });
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: dir * x.get() * span }] })), wheel = useAnimatedStyle(() => ({ transform: [{ rotate: `${dir * x.get() * 360}deg` }] }));
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(x.get(), [0, 1], ["#11153A", c.carbon]) }));
  const label = busy ? t("لحظة", "One moment") : on ? t("متصل. اسحب للخلف لإنهاء الوردية", "Online. Slide back to end the shift") : t("اسحب الدفّة وابدأ الوردية", "Slide the helm to start your shift");
  return (
    <GestureDetector gesture={pan}>
      <Animated.View onLayout={(e) => setW(e.nativeEvent.layout.width)} accessible accessibilityRole="switch" accessibilityState={{ checked: on, busy }} accessibilityLabel={label} accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={() => commit(!on)}
        {...(Platform.OS === "web" ? ({ tabIndex: 0, onKeyDown: (e: { key: string }) => { if (e.key === "Enter" || e.key === " ") commit(!on); } } as object) : {})}
        style={[{ minHeight: KNOB + PAD * 2, borderRadius: 3, justifyContent: "center" }, track]}>
        <View style={{ paddingStart: on ? 18 : KNOB + 18, paddingEnd: on ? KNOB + 18 : 18 }}><T weight="bold" size={16} style={{ color: "#FFFFFF" }}>{label}</T></View>
        <Animated.View style={[{ position: "absolute", start: PAD, width: KNOB, height: KNOB, borderRadius: 3, backgroundColor: "#FFFFFF", alignItems: "center", justifyContent: "center" }, knob]}>
          <Animated.View style={wheel}><Helm size={46} color="#2536D9" /></Animated.View><View style={{ position: "absolute" }}><Route size={46} color="#2536D9" /></View>
        </Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}
