import { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import { useReducedMotion } from "react-native-reanimated";
import { useTheme } from "@/ui/theme";
import { foldPath, plot, type LngLat } from "./line";

/** The same drawing as the Skia version, traced with an SVG dash. */
export function RouteDraw({ points, height, label }: { points: LngLat[]; height: number; label: string }) {
  const { c } = useTheme(), still = useReducedMotion(), [w, setW] = useState(0), ref = useRef<SVGPathElement>(null), key = JSON.stringify(points);
  const { d, dots } = useMemo(() => { const dots = plot(JSON.parse(key) as LngLat[], w, height); return { dots, d: foldPath(dots) }; }, [key, w, height]);
  useEffect(() => { if (still || !d) return; ref.current?.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 1300, delay: 180, easing: "cubic-bezier(.6,0,.2,1)", fill: "backwards" }); }, [d, still]);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height }} accessible accessibilityRole="image" accessibilityLabel={label}>
      <svg width={w} height={height} fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} stroke={c.line} strokeWidth={2} /><path ref={ref} d={d} pathLength={1} strokeDasharray="1 1" stroke={c.carbon} strokeWidth={6} />{dots.map((p, i) => <g key={i}><circle cx={p.x} cy={p.y} r={i === 0 ? 7 : 10} fill={i === 0 ? c.ink : c.carbon} /><circle cx={p.x} cy={p.y} r={i === 0 ? 3 : 4.5} fill={c.bg} /></g>)}</svg>
    </View>
  );
}
