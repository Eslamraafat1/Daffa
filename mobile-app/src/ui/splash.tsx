import * as SplashScreen from "expo-splash-screen";
import { useEffect, useState } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Helm, Route } from "./mark";
import { useTheme } from "./theme";
import { Perf } from "./perf";

/** Starts as an exact copy of the system splash, turns the wheel once, then tears apart along the route to show the app. */
export function SplashHandOver({ ready }: { ready: boolean }) {
  const { c } = useTheme(), { height } = useWindowDimensions(), still = useReducedMotion(), [gone, setGone] = useState(false), spin = useSharedValue(0), open = useSharedValue(0);
  useEffect(() => {
    if (!ready) return; void SplashScreen.hideAsync();
    const end = () => setGone(true);
    if (still) { open.set(withTiming(1, { duration: 160 }, (ok) => { "worklet"; if (ok) scheduleOnRN(end); })); return; }
    spin.set(withTiming(360, { duration: 760, easing: Easing.bezier(0.7, 0, 0.2, 1) }));
    open.set(withDelay(640, withTiming(1, { duration: 520, easing: Easing.bezier(0.7, 0, 0.2, 1) }, (ok) => { "worklet"; if (ok) scheduleOnRN(end); })));
  }, [ready, still, spin, open]);
  const wheel = useAnimatedStyle(() => ({ transform: [{ rotate: `${spin.get()}deg` }] })), up = useAnimatedStyle(() => ({ opacity: still ? 1 - open.get() : 1, transform: [{ translateY: still ? 0 : -open.get() * (height / 2 + 20) }] })), down = useAnimatedStyle(() => ({ opacity: still ? 1 - open.get() : 1, transform: [{ translateY: still ? 0 : open.get() * (height / 2 + 20) }] })), mark = useAnimatedStyle(() => ({ opacity: 1 - open.get() * 2.2 }));
  if (gone) return null;
  return (
    <View style={[StyleSheet.absoluteFill, { zIndex: 99 }]} pointerEvents="none" aria-hidden>
      <Animated.View style={[{ position: "absolute", start: 0, end: 0, top: 0, height: height / 2 }, up]}><View style={{ flex: 1, backgroundColor: c.bg }} /><View style={{ position: "absolute", bottom: -7, start: 0, end: 0 }}><Perf color={c.bg} /></View></Animated.View>
      <Animated.View style={[{ position: "absolute", start: 0, end: 0, bottom: 0, height: height / 2 + 1, backgroundColor: c.bg }, down]} />
      <Animated.View style={[StyleSheet.absoluteFill, { alignItems: "center", justifyContent: "center" }, mark]}><View style={{ width: 112, height: 112 }}><Animated.View style={wheel}><Helm size={112} color={c.carbon} /></Animated.View><View style={{ position: "absolute" }}><Route size={112} color={c.carbon} /></View></View></Animated.View>
    </View>
  );
}
