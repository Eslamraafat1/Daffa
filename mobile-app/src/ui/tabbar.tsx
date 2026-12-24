import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { feel } from "@/lib/feel";
import { Icon, type IconName } from "./icon";
import { Perf } from "./perf";
import { T } from "./text";
import { copyColor, useTheme } from "./theme";

export type TabSpec = Record<string, { icon: IconName; label: string; dot?: boolean }>;
/** The foot of the form. The open page's tab is a coloured stub pulled up out of the edge. */
export function TabBar({ state, emitter, navigateToTab, tabs }: BottomTabBarProps & { tabs: TabSpec }) {
  const theme = useTheme(), { c } = theme, at = useSafeAreaInsets(), lead = copyColor(theme, theme.lead);
  return (
    <View style={{ backgroundColor: c.bg }}>
      <Perf color={c.surface} side="top" />
      <View accessibilityRole="tablist" style={{ flexDirection: "row", backgroundColor: c.surface, paddingBottom: Math.max(at.bottom, 8), paddingHorizontal: 8 }}>
        {state.routes.map((r, i) => { const s = tabs[r.name]; if (!s) return null; const on = state.index === i; return (
          <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={s.label} style={st.tab}
            onPress={() => { feel.tap(); const e = emitter.emit({ type: "tabPress", target: r.key, canPreventDefault: true }); if (!on && !e.defaultPrevented) navigateToTab(r.key); }}>
            <View style={[st.stub, on && { backgroundColor: lead, marginTop: -16, paddingTop: 12, minHeight: 66 }]}>
              <Icon name={s.icon} size={24} color={on ? c.onCopy : c.inkMuted} weight={on ? 2.2 : 1.9} />{s.dot && !on ? <View style={{ position: "absolute", top: 4, end: "28%", width: 9, height: 9, borderRadius: 5, backgroundColor: c.carbon }} /> : null}
              <T size={12.5} weight={on ? "bold" : "mid"} center numberOfLines={1} maxFontSizeMultiplier={1.25} style={{ color: on ? c.onCopy : c.inkMuted }}>{s.label}</T>
            </View>
          </Pressable>); })}
      </View>
    </View>
  );
}
const st = StyleSheet.create({ tab: { flex: 1, minHeight: 56, justifyContent: "flex-end" }, stub: { alignItems: "center", gap: 1, paddingVertical: 5, borderTopStartRadius: 3, borderTopEndRadius: 3 } });
