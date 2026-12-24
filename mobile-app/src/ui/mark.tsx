import Animated, { cancelAnimation, Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";
import { useEffect } from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";
import { T } from "./text";
import { useTheme } from "./theme";

const GRIPS = [0, 60, 120, 180, 240, 300];
export function Helm({ size, color }: { size: number; color: string }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48" fill="none"><Circle cx={24} cy={24} r={14.5} stroke={color} strokeWidth={5.5} />{GRIPS.map((a) => <Rect key={a} x={21.25} y={1} width={5.5} height={8} rx={1} fill={color} transform={`rotate(${a} 24 24)`} />)}</Svg>;
}
export function Route({ size, color }: { size: number; color: string }) {
  return <Svg width={size} height={size} viewBox="0 0 48 48" fill="none"><Path d="M14 28.5 20.5 19l6.5 10L34 19.5" stroke={color} strokeWidth={4.6} strokeLinejoin="round" strokeLinecap="round" /></Svg>;
}
export function Mark({ size = 32, color }: { size?: number; color?: string }) {
  const { c } = useTheme(), k = color ?? c.carbon;
  return <View style={{ width: size, height: size }} aria-hidden><Helm size={size} color={k} /><View style={{ position: "absolute" }}><Route size={size} color={k} /></View></View>;
}
/** The wheel turns, the route stays: the brand's waiting state. */
export function Loader({ label, size = 34 }: { label?: string; size?: number }) {
  const { c } = useTheme(), still = useReducedMotion(), a = useSharedValue(0);
  useEffect(() => { if (still) return; a.set(withRepeat(withTiming(360, { duration: 2400, easing: Easing.bezier(0.7, 0, 0.2, 1) }), -1)); return () => cancelAnimation(a); }, [a, still]);
  const spin = useAnimatedStyle(() => ({ transform: [{ rotate: `${a.get()}deg` }] }));
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} style={{ alignItems: "center", gap: 10 }}>
      <View style={{ width: size, height: size }}><Animated.View style={spin}><Helm size={size} color={c.carbon} /></Animated.View><View style={{ position: "absolute" }}><Route size={size} color={c.carbon} /></View></View>
      {label ? <T kind="small">{label}</T> : null}
    </View>
  );
}
