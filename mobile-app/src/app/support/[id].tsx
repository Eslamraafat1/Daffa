import { useMutation } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { FlatList, TextInput, View } from "react-native";
import { api } from "@/lib/api";
import { useChat, type Chat } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { isArabic, useI18n, when } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { Confirm, toast } from "@/ui/overlay";
import { Btn, IconBtn } from "@/ui/press";
import { Screen, State } from "@/ui/screen";
import { FONT, Print, T } from "@/ui/text";
import { Field, Paper, useTheme } from "@/ui/theme";
export default function Conversation() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t, lang, rtl } = useI18n(), { c } = useTheme(), q = useChat(id), [text, setText] = useState(""), [ask, setAsk] = useState(false), closed = q.data?.status === "closed", ar = isArabic(text) || (!text && rtl);
  const again = () => { void queryClient.invalidateQueries({ queryKey: ["ticket", id] }); void queryClient.invalidateQueries({ queryKey: ["tickets"] }); };
  /* The message appears at once; if it cannot be sent, the words go back into the box. */
  const send = useMutation({ mutationFn: (body: string) => api("POST", `/tickets/${id}/messages`, { body: { body } }), onMutate: (body) => { setText(""); queryClient.setQueryData<Chat>(["ticket", id], (x) => x && { ...x, messages: [...x.messages, { id: `local-${randomUUID()}`, body, fromOps: false, at: new Date().toISOString() }] }); }, onError: (e, body) => { setText(body); toast(errorText(e), true); }, onSettled: again });
  const close = useMutation({ mutationFn: () => api("POST", `/tickets/${id}/close`), onSuccess: () => { setAsk(false); again(); }, onError: (e) => toast(errorText(e), true) });
  const say = () => { const b = text.trim(); if (b && !send.isPending) send.mutate(b); };
  return (
    <Screen scroll={false} title={q.data?.subject} right={q.data && !closed ? <IconBtn name="check" label={t("أغلق المحادثة", "Close the conversation")} onPress={() => setAsk(true)} /> : undefined} head={q.data?.orderCode ? <Print size={22}>{q.data.orderCode}</Print> : undefined}
      foot={closed ? <T center tone="inkMuted">{t("أُغلقت هذه المحادثة. ابدأ أخرى إن احتجت.", "This conversation is closed. Start another if you need to.")}</T> : <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 8 }}><TextInput value={text} onChangeText={setText} multiline placeholder={t("اكتب ردك", "Write a reply")} accessibilityLabel={t("اكتب ردك", "Write a reply")} placeholderTextColor={c.inkMuted} maxLength={3000} maxFontSizeMultiplier={1.6} style={[{ flex: 1, minHeight: 50, maxHeight: 140, borderWidth: 1.5, borderColor: c.line, borderRadius: 3, paddingHorizontal: 12, paddingVertical: 12, color: c.ink, fontSize: 16, fontFamily: ar ? FONT.ar : FONT.en, textAlign: rtl ? "right" : "left" }, { outlineStyle: "none" } as object]} /><Btn small icon="send" label={t("أرسل", "Send")} disabled={!text.trim()} busy={send.isPending} onPress={say} /></View>}>
      <State q={q}>{q.data ? <FlatList inverted data={[...q.data.messages].reverse()} keyExtractor={(m) => m.id} contentContainerStyle={{ padding: 20, gap: 12 }} keyboardShouldPersistTaps="handled" renderItem={({ item: m }) => {
        const inner = <><T>{m.body}</T><T kind="label">{m.fromOps ? `${t("دفّة", "Daffa")} · ` : ""}{m.id.startsWith("local-") ? t("يُرسل", "Sending") : when(m.at, lang)}</T></>, box = { maxWidth: "84%", alignSelf: m.fromOps ? "flex-start" : "flex-end", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 3, gap: 2 } as const;
        return m.fromOps ? <Field copy="carbon" style={box}>{inner}</Field> : <Paper style={{ ...box, borderWidth: 1, borderColor: c.line }}>{inner}</Paper>; }} /> : null}</State>
      <Confirm open={ask} onClose={() => setAsk(false)} busy={close.isPending} onYes={() => close.mutate()} title={t("حُلّت المشكلة؟", "Is it solved?")} body={t("تبقى المحادثة محفوظة ويمكنك قراءتها.", "The conversation stays here for you to read.")} yes={t("نعم، أغلقها", "Yes, close it")} no={t("ليس بعد", "Not yet")} />
    </Screen>
  );
}
