import { useEffect, useRef, type ReactNode } from "react";
import { View, type ViewInstance } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";

type Rect = { x: number; y: number; w: number; h: number };
let from: { id: string; rect: Rect; at: number } | null = null;
/** Remembers where a card was on screen, so the next screen can start from there. */
export function remember(id: string, view: ViewInstance | null, then: () => void) {
  if (!view) { then(); return; }
  view.measureInWindow((x, y, w, h) => { from = { id, rect: { x, y, w, h }, at: Date.now() }; then(); });
}
/** The card from the list becomes this one: it opens in the list position and travels to its own. Works on every platform. */
export function Morph({ id, children }: { id: string; children: ReactNode }) {
  const ref = useRef<ViewInstance>(null), still = useReducedMotion(), p = useSharedValue(1), d = useSharedValue<Rect>({ x: 0, y: 0, w: 1, h: 1 });
  useEffect(() => {
    const src = from; if (still || !src || src.id !== id || Date.now() - src.at > 1200) return;
    from = null; p.set(0);
    const t = requestAnimationFrame(() => ref.current?.measureInWindow((x, y, w) => { if (!w) { p.set(1); return; } d.set({ x: src.rect.x + src.rect.w / 2 - (x + w / 2), y: src.rect.y - y, w: src.rect.w / w, h: 1 }); p.set(withTiming(1, { duration: 420, easing: Easing.bezier(0.2, 0.8, 0.2, 1) })); }));
    return () => cancelAnimationFrame(t);
  }, [id, still, p, d]);
  const move = useAnimatedStyle(() => { const k = 1 - p.get(), r = d.get(); return { opacity: 0.35 + 0.65 * p.get(), transform: [{ translateX: r.x * k }, { translateY: r.y * k }, { scale: 1 + (r.w - 1) * k }], transformOrigin: "50% 0%" }; });
  return <View ref={ref} collapsable={false} style={{ zIndex: 2 }}><Animated.View style={move}>{children}</Animated.View></View>;
}
