import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";
import { feel } from "@/lib/feel";
import { T } from "./text";
import { useTheme } from "./theme";

/** Worn rubber: gaps where the ink did not take. Fixed positions, so the same stamp always looks the same. */
const GAPS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 37.7) % 100, y: (i * 61.3) % 100, r: 0.5 + ((i * 7) % 5) * 0.32 }));
export function Stamp({ text, color, delay = 0, size = 40, onHit }: { text: string; color?: string; delay?: number; size?: number; onHit?: () => void }) {
  const { c } = useTheme(), still = useReducedMotion(), s = useSharedValue(still ? 1 : 2.6), o = useSharedValue(still ? 1 : 0), ink = color ?? c.carbon;
  useEffect(() => {
    const hit = () => { feel.stamp(); onHit?.(); };
    if (still) { hit(); return; }
    o.set(withDelay(delay, withTiming(1, { duration: 90 })));
    s.set(withDelay(delay, withSequence(withTiming(0.93, { duration: 190, easing: Easing.in(Easing.cubic) }, (done) => { "worklet"; if (done) scheduleOnRN(hit); }), withTiming(1, { duration: 150, easing: Easing.out(Easing.quad) }))));
    // The stamp lands once, when it is mounted.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const a = useAnimatedStyle(() => ({ opacity: o.get(), transform: [{ rotate: "-9deg" }, { scale: s.get() }] }));
  return (
    <Animated.View accessible accessibilityLabel={text} style={[{ alignSelf: "center", borderWidth: 5, borderColor: ink, borderRadius: 6, padding: 4 }, a]}>
      <View style={{ borderWidth: 1.5, borderColor: ink, borderRadius: 2, paddingHorizontal: size * 0.5, paddingVertical: size * 0.12 }}><T kind="hero" size={size} center style={{ color: ink }}>{text}</T></View>
      <View style={{ position: "absolute", top: 0, bottom: 0, start: 0, end: 0 }} pointerEvents="none"><Svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none">{GAPS.map((g, i) => <Circle key={i} cx={g.x} cy={g.y} r={g.r} fill={c.bg} opacity={0.75} />)}</Svg></View>
    </Animated.View>
  );
}
