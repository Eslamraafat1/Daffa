import { createContext, use, useRef, useState, type ReactNode } from "react";
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps, type TextStyle } from "react-native";
import { isArabic, useI18n } from "@/lib/i18n";
import { feel } from "@/lib/feel";
import { Icon, type IconName } from "./icon";
import { FONT, T } from "./text";
import { useTheme } from "./theme";

/** A printed form: boxes share their borders, like the cells of a paper waybill. */
export function Form({ children }: { children: ReactNode }) { const { c } = useTheme(); return <View style={[st.form, { borderColor: c.line, backgroundColor: c.surface }]}>{children}</View>; }
/** Cells share a row by weight. A cell on its own line keeps its natural height, so an error under it is never cut. */
export const InRow = createContext(false);
export function Cells({ children }: { children: ReactNode }) { return <InRow value><View style={{ flexDirection: "row" }}>{children}</View></InRow>; }

type CellProps = Omit<TextInputProps, "style"> & { label: string; error?: string | null; ltr?: boolean; grow?: number; after?: ReactNode; print?: boolean };
export function Cell({ label, error, ltr, grow = 1, after, print, ...p }: CellProps) {
  const row = use(InRow), { c } = useTheme(), { rtl } = useI18n(), [on, setOn] = useState(false), ref = useRef<TextInputInstance>(null), v = p.value ?? "", ar = isArabic(v) || (!v && rtl && !ltr);
  return (
    <Pressable accessible={false} onPress={() => ref.current?.focus()} style={[st.cell, row && { flexGrow: grow, flexBasis: 0 }, { borderColor: c.line, backgroundColor: on ? c.sunk : "transparent" }]}>
      <T kind="label" tone={error ? "bad" : on ? "carbon" : "inkMuted"}>{label}</T>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
        <TextInput ref={ref} accessibilityLabel={label} aria-invalid={!!error} placeholderTextColor={`${c.inkMuted}99`} selectionColor={c.carbon} maxFontSizeMultiplier={1.6} {...p}
          onFocus={(e) => { setOn(true); p.onFocus?.(e); }} onBlur={(e) => { setOn(false); p.onBlur?.(e); }}
          style={[st.input, { color: c.ink, fontFamily: print ? FONT.print : ar ? FONT.arMid : FONT.enMid, fontSize: print ? 24 : 17, textAlign: rtl ? "right" : "left", writingDirection: ltr ? "ltr" : rtl ? "rtl" : "ltr" }, p.multiline && { minHeight: 64, textAlignVertical: "top" }, Platform.OS === "web" && ({ outlineStyle: "none", direction: ltr ? "ltr" : undefined } as unknown as TextStyle)]} />
        {after}
      </View>
      {error ? <T kind="small" tone="bad" accessibilityLiveRegion="polite">{error}</T> : null}
    </Pressable>
  );
}
export type Choice<V extends string> = { value: V; label: string; icon?: IconName };
/** Pick one. Options are ticked boxes printed on the form, not pills. */
export function Pick<V extends string>({ label, value, options, onChange, wrap }: { label?: string; value: V | null; options: readonly Choice<V>[]; onChange: (v: V) => void; wrap?: boolean }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[st.cell, { borderColor: c.line, gap: 8 }]}>
      {label ? <T kind="label">{label}</T> : null}
      <View style={{ flexDirection: "row", gap: 8, flexWrap: wrap ? "wrap" : "nowrap", paddingBottom: 4 }}>
        {options.map((o) => { const on = o.value === value; return (
          <Pressable key={o.value} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={o.label} onPress={() => { feel.tap(); onChange(o.value); }}
            style={[st.opt, !wrap && { flex: 1 }, { borderColor: on ? c.ink : c.line, backgroundColor: on ? c.ink : "transparent" }]}>
            {o.icon ? <Icon name={o.icon} size={20} color={on ? c.bg : c.ink} /> : null}<T size={14.5} weight="mid" center style={{ color: on ? (c.bg.length === 7 ? c.bg : "#fff") : c.ink }}>{o.label}</T>
          </Pressable>); })}
      </View>
    </View>
  );
}
/** Tabs as the labelled edges of filed sheets. */
export function Edges<V extends string>({ value, options, onChange }: { value: V; options: readonly { value: V; label: string; count?: number }[]; onChange: (v: V) => void }) {
  const { c } = useTheme();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: "row", borderBottomWidth: 2, borderColor: c.ink }}>
      {options.map((o) => { const on = o.value === value; return (
        <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { feel.tap(); onChange(o.value); }} style={[st.edge, { backgroundColor: on ? c.ink : "transparent" }]}>
          <T size={14.5} weight={on ? "bold" : "mid"} center numberOfLines={1} style={{ color: on ? c.bg : c.inkMuted }}>{o.label}{o.count ? ` ${o.count}` : ""}</T>
        </Pressable>); })}
    </View>
  );
}
export function Tick({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  const { c } = useTheme();
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} accessibilityLabel={label} onPress={() => { feel.notch(); onChange(!checked); }} style={{ flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52, paddingVertical: 8 }}>
      <View style={{ width: 28, height: 28, borderWidth: 2, borderColor: c.ink, borderRadius: 2, alignItems: "center", justifyContent: "center", backgroundColor: checked ? c.ink : "transparent" }}>{checked ? <Icon name="check" size={18} color={c.bg} weight={3} /> : null}</View>
      <T weight="mid" style={{ flex: 1 }}>{label}</T>
    </Pressable>
  );
}
const st = StyleSheet.create({
  form: { borderTopWidth: 1, borderStartWidth: 1, borderRadius: 3, overflow: "hidden" },
  cell: { borderEndWidth: 1, borderBottomWidth: 1, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6, minHeight: 66 },
  input: { flex: 1, minHeight: 34, paddingVertical: 2, paddingHorizontal: 0, minWidth: 0 },
  opt: { minHeight: 46, borderWidth: 1.5, borderRadius: 3, paddingHorizontal: 12, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8 },
  edge: { flex: 1, minHeight: 46, alignItems: "center", justifyContent: "center", paddingHorizontal: 6, borderTopStartRadius: 3, borderTopEndRadius: 3 },
});
