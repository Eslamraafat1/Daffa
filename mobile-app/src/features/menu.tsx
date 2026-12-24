import { router, type Href } from "expo-router";
import { View } from "react-native";
import { Icon, type IconName } from "@/ui/icon";
import { Tap } from "@/ui/press";
import { T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export type Item = { icon: IconName; label: string; sub?: string; to?: Href; onPress?: () => void; bad?: boolean };
/** A printed index: one ruled line per page. */
export function Menu({ items }: { items: Item[] }) {
  const { c } = useTheme();
  return <Paper>{items.map((i, n) => <Tap key={i.label} accessibilityRole={i.to ? "link" : "button"} accessibilityLabel={i.label} onPress={() => (i.to ? router.push(i.to) : i.onPress?.())} style={{ flexDirection: "row", alignItems: "center", gap: 14, minHeight: 62, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: n ? 1 : 0, borderColor: c.line }}><Icon name={i.icon} size={24} tone={i.bad ? "bad" : "ink"} /><View style={{ flex: 1 }}><T weight="bold" size={16.5} tone={i.bad ? "bad" : "ink"}>{i.label}</T>{i.sub ? <T kind="small">{i.sub}</T> : null}</View>{i.to ? <Icon name="chevron" size={18} tone="inkMuted" /> : null}</Tap>)}</Paper>;
}
