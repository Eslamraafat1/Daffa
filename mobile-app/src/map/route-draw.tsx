import { Canvas, Circle, Group, Path, Skia } from "@shopify/react-native-skia";
import { useEffect, useMemo, useState } from "react";
import { View } from "react-native";
import { Easing, useReducedMotion, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { useTheme } from "@/ui/theme";
import { foldPath, plot, type LngLat } from "./line";

/** A route traced in carbon ink on the sheet: Skia trims the path, so the line draws itself on the UI thread. */
export function RouteDraw({ points, height, label }: { points: LngLat[]; height: number; label: string }) {
  const { c } = useTheme(), still = useReducedMotion(), [w, setW] = useState(0), t = useSharedValue(0), key = JSON.stringify(points);
  const { path, dots } = useMemo(() => { const dots = plot(JSON.parse(key) as LngLat[], w, height); return { dots, path: Skia.Path.MakeFromSVGString(foldPath(dots) || "M0 0") ?? Skia.Path.Make() }; }, [key, w, height]);
  useEffect(() => { t.set(0); t.set(still ? 1 : withDelay(180, withTiming(1, { duration: 1300, easing: Easing.bezier(0.6, 0, 0.2, 1) }))); }, [t, key, still]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <Canvas style={{ flex: 1 }}>
        <Group><Path path={path} style="stroke" strokeWidth={2} color={c.line} strokeCap="round" strokeJoin="round" /><Path path={path} style="stroke" strokeWidth={6} color={c.carbon} strokeCap="round" strokeJoin="round" start={0} end={t} /></Group>
        {dots.map((d, i) => <Group key={i}><Circle cx={d.x} cy={d.y} r={i === 0 ? 7 : 10} color={i === 0 ? c.ink : c.carbon} /><Circle cx={d.x} cy={d.y} r={i === 0 ? 3 : 4.5} color={c.bg} /></Group>)}
      </Canvas>
    </View>
  );
}
