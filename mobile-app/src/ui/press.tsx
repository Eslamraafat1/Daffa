import type { ReactNode } from "react";
import { Pressable, type PressableProps, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { feel } from "@/lib/feel";
import { Icon, type IconName } from "./icon";
import { T } from "./text";
import { useTheme } from "./theme";

const AP = Animated.createAnimatedComponent(Pressable);
type BtnProps = { label: string; onPress: () => void; icon?: IconName; kind?: "main" | "line" | "bare" | "bad"; busy?: boolean; disabled?: boolean; small?: boolean; hint?: string; style?: StyleProp<ViewStyle> };
/** The main button is printed twice: a carbon ghost sits under it and closes up when pressed. */
export function Btn({ label, onPress, icon, kind = "main", busy, disabled, small, hint, style }: BtnProps) {
  const { c, dark } = useTheme(), off = !!disabled || !!busy, down = useSharedValue(0), still = useReducedMotion();
  const main = kind === "main", bg = main ? c.carbon : kind === "bad" ? c.bad : kind === "line" ? c.surface : "transparent", fg = main ? c.onCarbon : kind === "bad" ? (dark ? "#0B0E24" : "#FFFFFF") : c.ink, d = main && !off && !still ? 4 : 0;
  const move = useAnimatedStyle(() => ({ transform: [{ translateX: -down.get() * d }, { translateY: down.get() * d }] }));
  return (
    <View style={[{ paddingBottom: main && !small ? 5 : 0, paddingStart: main && !small ? 5 : 0 }, style]}>
      {main && !small && !off ? <View style={[StyleSheet.absoluteFill, { start: 0, end: 5, top: 5, left: undefined, right: undefined, backgroundColor: c.carbon, opacity: 0.28, borderRadius: 3 }]} /> : null}
      <AP accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} accessibilityState={{ disabled: off, busy: !!busy }} disabled={off} onPress={() => { feel.tap(); onPress(); }}
        onPressIn={() => down.set(withTiming(1, { duration: 70 }))} onPressOut={() => down.set(withTiming(0, { duration: 160 }))}
        style={[st.btn, small && st.small, { backgroundColor: bg, borderColor: kind === "line" ? c.ink : "transparent", opacity: off && !busy ? 0.45 : 1 }, move]}>
        {icon ? <Icon name={icon} size={small ? 18 : 21} color={fg} /> : null}
        <T weight="bold" center size={small ? 14 : 16.5} style={{ color: fg, flexShrink: 1 }}>{busy ? "…" : label}</T>
      </AP>
    </View>
  );
}
/** Any tappable surface: dims slightly, never bounces. */
export function Tap({ children, style, ...p }: Omit<PressableProps, "style" | "children"> & { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <Pressable accessibilityRole="button" {...p} onPress={(e) => { feel.tap(); p.onPress?.(e); }} style={({ pressed }) => [style, pressed && { opacity: 0.72 }, p.disabled ? { opacity: 0.45 } : null]}>{children}</Pressable>;
}
export function IconBtn({ name, label, onPress, tone, badge }: { name: IconName; label: string; onPress: () => void; tone?: "ink" | "carbon"; badge?: boolean }) {
  const { c } = useTheme();
  return <Tap accessibilityLabel={label} onPress={onPress} hitSlop={6} style={st.icon}><Icon name={name} size={24} tone={tone ?? "ink"} />{badge ? <View style={{ position: "absolute", top: 9, end: 9, width: 9, height: 9, borderRadius: 5, backgroundColor: c.bad, borderWidth: 1.5, borderColor: c.bg }} /> : null}</Tap>;
}
const st = StyleSheet.create({
  btn: { minHeight: 56, paddingHorizontal: 18, paddingVertical: 10, borderRadius: 3, borderWidth: 1.5, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 },
  small: { minHeight: 44, paddingHorizontal: 14, paddingVertical: 6 },
  icon: { width: 46, height: 46, alignItems: "center", justifyContent: "center" },
});
