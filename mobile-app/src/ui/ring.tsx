import { useEffect, useState } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { Print } from "./text";
import { useTheme } from "./theme";

const AC = Animated.createAnimatedComponent(Circle);
/** Time left to answer. The ring empties smoothly, the number counts, and the last five seconds are felt in the hand. */
export function Ring({ endsAt, windowS, size = 148, onEnd }: { endsAt: string; windowS: number; size?: number; onEnd: () => void }) {
  const { c } = useTheme(), { t } = useI18n(), r = size / 2 - 8, len = 2 * Math.PI * r, end = new Date(endsAt).getTime(), left = () => Math.max(0, Math.ceil((end - Date.now()) / 1000)), [s, setS] = useState(left), p = useSharedValue(Math.min(1, Math.max(0, (end - Date.now()) / (windowS * 1000))));
  useEffect(() => {
    const ms = Math.max(0, end - Date.now()); p.set(Math.min(1, ms / (windowS * 1000))); p.set(withTiming(0, { duration: ms, easing: Easing.linear }));
    let prev = -1; const i = setInterval(() => { const n = Math.max(0, Math.ceil((end - Date.now()) / 1000)); if (n === prev) return; prev = n; setS(n); if (n > 0 && n <= 5) feel.tear(); if (n === 0) { clearInterval(i); onEnd(); } }, 200);
    return () => clearInterval(i);
    // Restart only for a new deadline; onEnd is stable in meaning.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [end, windowS]);
  const dash = useAnimatedProps(() => ({ strokeDashoffset: len * (1 - p.get()) }));
  return (
    <View accessible accessibilityRole="timer" accessibilityLabel={t(`باقي ${s} ثانية`, `${s} seconds left`)} style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}><Circle cx={size / 2} cy={size / 2} r={r} stroke={c.line} strokeWidth={12} fill="none" /><AC cx={size / 2} cy={size / 2} r={r} stroke={s <= 5 ? c.bad : c.ink} strokeWidth={12} fill="none" strokeDasharray={`${len} ${len}`} animatedProps={dash} /></Svg>
      <Print size={size * 0.46} tone={s <= 5 ? "bad" : "ink"} center>{s}</Print>
    </View>
  );
}
