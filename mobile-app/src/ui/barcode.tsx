import JsBarcode from "jsbarcode";
import { useMemo } from "react";
import { View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { useTheme } from "./theme";

/** A real CODE128 barcode, scannable by the driver's camera and any warehouse gun. */
export function Barcode({ code, height = 56 }: { code: string; height?: number }) {
  const { c, dark } = useTheme();
  const { d, n } = useMemo(() => {
    const out: { encodings?: { data: string }[] } = {}; JsBarcode(out, code, { format: "CODE128" });
    const bits = (out.encodings ?? []).map((e) => e.data).join(""); let path = "";
    for (let i = 0; i < bits.length; i++) if (bits[i] === "1") { let w = 1; while (bits[i + w] === "1") w++; path += `M${i} 0h${w}v1h-${w}z`; i += w; }
    return { d: path, n: bits.length };
  }, [code]);
  // Scanners need dark bars on a light ground, so at night the code keeps its own white label.
  return <View accessible accessibilityRole="image" accessibilityLabel={code} style={dark ? { backgroundColor: "#FFFFFF", borderRadius: 3, padding: 10, height: height + 20 } : { height }}><Svg width="100%" height="100%" viewBox={`0 0 ${n} 1`} preserveAspectRatio="none"><Path d={d} fill={dark ? "#0B0E24" : c.ink} /></Svg></View>;
}
