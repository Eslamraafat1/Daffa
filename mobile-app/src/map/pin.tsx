import { View } from "react-native";
import { Icon } from "@/ui/icon";
import { Print } from "@/ui/text";
import { useTheme } from "@/ui/theme";
import type { Pin } from "./types";

/** Colour says who: pink where the merchant hands over, yellow the driver, carbon the recipient's door. */
export function PinView({ pin }: { pin: Pin }) {
  const { c } = useTheme(), driver = pin.kind === "driver", bg = driver ? c.yellow : pin.kind === "pickup" ? c.pink : c.carbon, fg = driver || pin.kind === "pickup" ? c.onCopy : c.onCarbon, s = driver ? 40 : 32;
  return (
    <View accessible accessibilityLabel={pin.name} style={{ width: s, height: s, borderRadius: driver ? s / 2 : 3, backgroundColor: bg, borderWidth: 2.5, borderColor: driver ? c.onCopy : c.surface, alignItems: "center", justifyContent: "center" }}>
      {driver ? <Icon name="car" size={22} color={c.onCopy} /> : pin.label ? <Print size={20} style={{ color: fg }}>{pin.label}</Print> : <Icon name={pin.kind === "pickup" ? "store" : "home"} size={17} color={fg} />}
    </View>
  );
}
