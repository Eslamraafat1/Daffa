import { Pressable, View } from "react-native";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { Icon } from "@/ui/icon";
import { T } from "@/ui/text";
import { copyColor, useTheme } from "@/ui/theme";
export type Side = "merchant" | "driver";
/** Two copies of the same form lie on the desk. The one you take comes forward. */
export function RolePick({ value, onChange }: { value: Side; onChange: (v: Side) => void }) {
  const theme = useTheme(), { t } = useI18n();
  return (
    <View accessibilityRole="radiogroup" style={{ flexDirection: "row", gap: 10 }}>
      {([["merchant", "pink", "store", t("أشحن", "I ship"), t("متجر أو عمل", "A shop or business")], ["driver", "yellow", "car", t("أقود", "I drive"), t("سيارة أو دراجة أو فان", "Car, bike or van")]] as const).map(([v, copy, icon, title, sub]) => { const on = v === value; return (
        <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${sub}`} onPress={() => { feel.notch(); onChange(v); }} style={{ flex: 1, minHeight: 128, borderRadius: 3, padding: 14, justifyContent: "space-between", backgroundColor: copyColor(theme, copy), borderWidth: 3, borderColor: on ? theme.c.ink : "transparent", opacity: on ? 1 : 0.5 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Icon name={icon} size={32} color="#11153A" />{on ? <Icon name="check" size={24} color="#11153A" weight={3} /> : null}</View><View><T kind="title" size={22} style={{ color: "#11153A" }}>{title}</T><T kind="small" style={{ color: "#11153A" }}>{sub}</T></View>
        </Pressable>); })}
    </View>
  );
}
