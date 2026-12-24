import { useEffect, type ReactNode } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut, SlideInDown, SlideInUp, SlideOutUp, useReducedMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { feel } from "@/lib/feel";
import { createStore } from "@/lib/store";
import { Btn } from "./press";
import { T } from "./text";
import { Paper, useTheme } from "./theme";
import { Perf } from "./perf";
import { Icon } from "./icon";

type Note = { id: number; text: string; bad?: boolean };
const notes = createStore<{ note: Note | null }>({ note: null });
let n = 0;
export const toast = (text: string, bad = false) => { if (bad) feel.no(); notes.set({ note: { id: ++n, text, bad } }); };
export function ToastHost() {
  const note = notes.useValue((s) => s.note), { c } = useTheme(), at = useSafeAreaInsets(), still = useReducedMotion();
  useEffect(() => { if (!note) return; const t = setTimeout(() => notes.set({ note: null }), 4200); return () => clearTimeout(t); }, [note]);
  if (!note) return null;
  return (
    <Animated.View key={note.id} entering={still ? FadeIn : SlideInUp.duration(260)} exiting={still ? FadeOut : SlideOutUp.duration(200)} style={[st.toast, { top: at.top + 8 }]} pointerEvents="box-none">
      <Pressable onPress={() => notes.set({ note: null })} accessibilityRole="alert" accessibilityLiveRegion="assertive" style={{ backgroundColor: note.bad ? c.bad : c.ink, borderRadius: 3, padding: 14, flexDirection: "row", gap: 10, alignItems: "center" }}>
        <Icon name={note.bad ? "alert" : "check"} color={c.bg} /><T weight="mid" style={{ color: c.bg, flex: 1 }}>{note.text}</T>
      </Pressable>
    </Animated.View>
  );
}
/** A sheet that slides up from the bottom edge, torn along its top. */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const at = useSafeAreaInsets(), { c } = useTheme(), still = useReducedMotion();
  return (
    <Modal visible={open} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: "flex-end", backgroundColor: "#070919A8" }}>
        <Pressable accessibilityLabel={title} accessible={false} style={{ flex: 1 }} onPress={onClose} />
        <Animated.View entering={still ? undefined : SlideInDown.duration(280)} accessibilityViewIsModal>
          <Perf color={c.surface} side="top" />
          <Paper style={{ borderRadius: 0, padding: 20, paddingBottom: at.bottom + 20, gap: 14 }}><T kind="title" size={23} accessibilityRole="header">{title}</T>{children}</Paper>
        </Animated.View>
      </View>
    </Modal>
  );
}
export function Confirm({ open, onClose, title, body, yes, no, bad, busy, onYes }: { open: boolean; onClose: () => void; title: string; body: string; yes: string; no: string; bad?: boolean; busy?: boolean; onYes: () => void }) {
  return <Drawer open={open} onClose={onClose} title={title}><T tone="inkMuted">{body}</T><Btn label={yes} kind={bad ? "bad" : "main"} busy={busy} onPress={onYes} /><Btn label={no} kind="bare" onPress={onClose} /></Drawer>;
}
const st = StyleSheet.create({ toast: { position: "absolute", start: 14, end: 14, zIndex: 50 } });
