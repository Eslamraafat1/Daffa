import { useState } from "react";
import { View } from "react-native";
import Svg, { Line, Path } from "react-native-svg";
import { useTheme } from "./theme";

/** The torn edge of a sheet: a strip of `color` with half-round punches bitten out of one side. */
export function Perf({ color, side = "bottom", r = 5 }: { color: string; side?: "top" | "bottom"; r?: number }) {
  const [w, setW] = useState(0), step = r * 3.2, n = Math.max(1, Math.round(w / step)), s = w / n, h = r + 3;
  const bites = Array.from({ length: n }, (_, i) => `H${(i + 0.5) * s - r} a${r} ${r} 0 0 1 ${2 * r} 0`).join(" ");
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: h, marginTop: side === "bottom" ? -0.5 : 0, marginBottom: side === "top" ? -0.5 : 0 }} aria-hidden>
      {w > 0 && <Svg width={w} height={h}><Path d={`M0 0 ${side === "bottom" ? `V${h}` : ""} ${side === "bottom" ? bites.replace(/H/g, "L").replace(/L([\d.]+)/g, `L$1 ${h}`) : ""} ${side === "bottom" ? `L${w} ${h} V0 Z` : `${bites} H${w} V${h} H0 Z`}`} fill={color} /></Svg>}
    </View>
  );
}
/** A dashed tear line with a punched half-circle at each end. `hole` is the colour behind the sheet. */
export function TearLine({ hole, line }: { hole: string; line?: string }) {
  const { c } = useTheme(), [w, setW] = useState(0);
  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={{ height: 18, justifyContent: "center", overflow: "hidden" }} aria-hidden>
      <Svg width={w} height={18}><Line x1={16} x2={Math.max(16, w - 16)} y1={9} y2={9} stroke={line ?? c.line} strokeWidth={2} strokeDasharray="2 6" strokeLinecap="round" /></Svg>
      <View style={{ position: "absolute", start: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: hole }} /><View style={{ position: "absolute", end: -9, width: 18, height: 18, borderRadius: 9, backgroundColor: hole }} />
    </View>
  );
}
