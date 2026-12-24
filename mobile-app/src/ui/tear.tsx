import { useState, type ReactNode } from "react";
import { View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, { Easing, interpolate, useAnimatedStyle, useReducedMotion, useSharedValue, withSpring, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { Icon } from "./icon";
import { Tap } from "./press";
import { T } from "./text";
import { Field } from "./theme";

/**
 * The bottom stub of a waybill. Dragging along the perforation peels it off; past halfway it tears and confirms.
 * A plain button does the same for anyone who cannot or does not want to drag.
 */
export function TearStub({ label, tapLabel, busy, onTear, children }: { label: string; tapLabel: string; busy: boolean; onTear: () => void; children?: ReactNode }) {
  const { dir } = useI18n(), still = useReducedMotion(), p = useSharedValue(0), notch = useSharedValue(0), torn = useSharedValue(0), w = useSharedValue(320), [done, setDone] = useState(false);
  const finish = () => { setDone(true); onTear(); };
  const rip = () => { if (busy || done) return; feel.tear(); if (still) { finish(); return; } p.set(withTiming(1, { duration: 260 })); torn.set(withTiming(1, { duration: 420, easing: Easing.in(Easing.quad) }, (ok) => { "worklet"; if (ok) scheduleOnRN(finish); })); };
  const pan = Gesture.Pan().enabled(!busy && !done).activeOffsetX([-10, 10]).failOffsetY([-14, 14])
    .onUpdate((e) => { const v = Math.min(1, Math.max(0, (e.translationX * dir) / (w.get() * 0.8))); p.set(v); const n = Math.floor(v * 12); if (n > notch.get()) scheduleOnRN(feel.notch); notch.set(n); })
    .onEnd((e) => { if (p.get() > 0.5 || e.velocityX * dir > 900) scheduleOnRN(rip); else { p.set(withSpring(0, { damping: 18, stiffness: 180 })); notch.set(0); } });
  const peel = useAnimatedStyle(() => { const v = p.get(), t = torn.get(); return { opacity: 1 - t * 0.9, transformOrigin: dir > 0 ? "100% 0%" : "0% 0%", transform: [{ translateX: dir * (v * 10 + t * 60) }, { translateY: v * 8 + t * 340 }, { rotate: `${dir * -(interpolate(v, [0, 1], [0, 7]) + t * 9)}deg` }] }; });
  const arrow = useAnimatedStyle(() => ({ transform: [{ translateX: dir * p.get() * 40 }] }));
  return (
    <View onLayout={(e) => w.set(e.nativeEvent.layout.width)}>
      <GestureDetector gesture={pan}>
        <Animated.View style={peel}>
          <Field copy="carbon" style={{ borderBottomStartRadius: 3, borderBottomEndRadius: 3, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 14, gap: 12 }}>
            {children}
            <View accessible accessibilityRole="button" accessibilityLabel={label} accessibilityActions={[{ name: "activate" }]} onAccessibilityAction={rip} style={{ minHeight: 60, borderWidth: 1.5, borderStyle: "dashed", borderColor: "#FFFFFF99", borderRadius: 3, flexDirection: "row", alignItems: "center", paddingHorizontal: 16, gap: 14 }}>
              <Animated.View style={arrow}><Icon name="arrow" size={26} /></Animated.View><T weight="bold" size={17} style={{ flex: 1 }}>{label}</T>
            </View>
            <Tap onPress={rip} disabled={busy} style={{ minHeight: 44, alignItems: "center", justifyContent: "center" }}><T size={14.5} weight="mid" center style={{ textDecorationLine: "underline" }}>{tapLabel}</T></Tap>
          </Field>
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
