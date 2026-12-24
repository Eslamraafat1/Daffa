import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, RefreshControl, ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { SyncStrip } from "@/features/sync-strip";
import { Btn, IconBtn } from "./press";
import { Loader } from "./mark";
import { Perf } from "./perf";
import { T } from "./text";
import { copyColor, Field, useTheme, type Copy } from "./theme";

export const goBack = () => { if (router.canGoBack()) router.back(); else router.replace("/"); };
export function TopBar({ title, right, close, onBack }: { title?: string; right?: ReactNode; close?: boolean; onBack?: () => void }) {
  const { t } = useI18n();
  return <View style={st.bar}><IconBtn name={close ? "close" : "back"} label={close ? t("إغلاق", "Close") : t("رجوع", "Back")} onPress={onBack ?? goBack} /><T kind="head" numberOfLines={1} accessibilityRole="header" style={{ flex: 1 }}>{title ?? ""}</T>{right}</View>;
}
type Props = { children: ReactNode; /** Printed on the coloured copy, above the tear. */ head?: ReactNode; copy?: Copy; title?: string; back?: boolean; close?: boolean; onBack?: () => void; right?: ReactNode; foot?: ReactNode; onRefresh?: () => void; refreshing?: boolean; pad?: boolean; tab?: boolean; scroll?: boolean; style?: StyleProp<ViewStyle> };
/** Every screen is one form: a coloured copy on top, torn off along a perforation, with white sheets below. */
export function Screen({ children, head, copy, title, back = true, close, onBack, right, foot, onRefresh, refreshing, pad = true, tab, scroll = true, style }: Props) {
  const theme = useTheme(), { c } = theme, at = useSafeAreaInsets(), field = copyColor(theme, copy ?? theme.lead);
  const top = <Field copy={copy} style={{ paddingTop: at.top + (tab || !back ? 12 : 0) }}>{!tab || title ? <View style={{ paddingHorizontal: back && !tab ? 6 : 20 }}>{back && !tab ? <TopBar title={title} right={right} close={close} onBack={onBack} /> : <T kind="title" accessibilityRole="header">{title}</T>}</View> : null}{head ? <View style={{ paddingHorizontal: 20, paddingBottom: 12, paddingTop: 2 }}>{head}</View> : <View style={{ height: 6 }} />}</Field>;
  const body = <View style={[pad && { padding: 20, gap: 20, paddingTop: 16 }, style]}>{children}</View>;
  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <StatusBar style={(copy ?? theme.lead) === "carbon" ? "light" : "dark"} />
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1, paddingBottom: foot || tab ? 24 : at.bottom + 32 }} keyboardShouldPersistTaps="handled" keyboardDismissMode="interactive" showsVerticalScrollIndicator={false}
          refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={c.carbon} colors={[c.carbon]} progressViewOffset={at.top} /> : undefined}>
          {Platform.OS === "ios" ? <View style={{ position: "absolute", top: -600, start: 0, end: 0, height: 600, backgroundColor: field }} /> : null}
          {top}<Perf color={field} /><SyncStrip />{body}
        </ScrollView>
      ) : <>{top}<Perf color={field} /><SyncStrip /><View style={[{ flex: 1 }, style]}>{children}</View></>}
      {foot ? <View style={[st.foot, { backgroundColor: c.surface, borderColor: c.line, paddingBottom: at.bottom + 12 }]}>{foot}</View> : null}
    </KeyboardAvoidingView>
  );
}
export function Section({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return <View style={{ gap: 10 }}><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 }}><T kind="head" accessibilityRole="header" style={{ flexShrink: 1 }}>{title}</T>{aside}</View>{children}</View>;
}
/** Loading, failure and nothing-here, so no screen is ever blank. */
export function State({ q, empty, children }: { q: { isPending: boolean; error: unknown; data?: unknown; refetch: () => unknown }; empty?: ReactNode; children: ReactNode }) {
  const { t } = useI18n();
  if (q.data === undefined && q.error) return <View style={st.state}><T center>{errorText(q.error)}</T><Btn label={t("أعد المحاولة", "Try again")} kind="line" onPress={() => void q.refetch()} /></View>;
  if (q.data === undefined) return <View style={st.state}><Loader label={t("لحظة", "One moment")} /></View>;
  return <>{empty ?? children}</>;
}
export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  const { c } = useTheme();
  return <View style={[st.empty, { borderColor: c.line }]}><T kind="head">{title}</T><T tone="inkMuted">{body}</T>{action ? <View style={{ marginTop: 8 }}>{action}</View> : null}</View>;
}
const st = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", minHeight: 52, gap: 2 },
  foot: { borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 12, gap: 10 },
  state: { paddingVertical: 56, alignItems: "center", gap: 18 },
  empty: { borderWidth: 1.5, borderStyle: "dashed", borderRadius: 3, padding: 20, gap: 4 },
});
