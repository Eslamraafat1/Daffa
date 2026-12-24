import { useMutation } from "@tanstack/react-query";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { api } from "@/lib/api";
import { codeFrom } from "@/lib/code";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { Cell, Form } from "@/ui/form";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function NewTicket() {
  const { code: about } = useLocalSearchParams<{ code?: string }>(), { t } = useI18n(), [subject, setSubject] = useState(""), [body, setBody] = useState(""), [code, setCode] = useState(about ?? ""), [bad, setBad] = useState<Record<string, string>>({});
  const send = useMutation({ mutationFn: () => api<{ id: string }>("POST", "/tickets", { body: { subject: subject.trim(), body: body.trim(), ...(code.trim() ? { orderCode: codeFrom(code) ?? code.trim() } : {}) } }), onSuccess: ({ id }) => { feel.ok(); void queryClient.invalidateQueries({ queryKey: ["tickets"] }); router.replace(`/support/${id}`); } });
  const go = () => { const e: Record<string, string> = {}; if (subject.trim().length < 3) e.subject = t("لخّصها في بضع كلمات.", "Sum it up in a few words."); if (body.trim().length < 5) e.body = t("اشرح ما حدث.", "Tell us what happened."); if (code.trim() && !codeFrom(code)) e.code = t("راجع رمز الشحنة.", "Check the parcel code."); setBad(e); if (!Object.keys(e).length) send.mutate(); };
  return (
    <Screen title={t("محادثة جديدة", "New conversation")} foot={<>{send.error ? <T tone="bad" weight="mid">{errorText(send.error)}</T> : null}<Btn icon="send" label={t("أرسل", "Send")} busy={send.isPending} onPress={go} /></>}>
      <Form><Cell label={t("الموضوع", "Subject")} value={subject} onChangeText={setSubject} error={bad.subject} maxLength={120} /><Cell label={t("رمز الشحنة (اختياري)", "Parcel code (optional)")} value={code} onChangeText={(v) => setCode(v.toUpperCase())} error={bad.code} ltr print autoCapitalize="characters" autoCorrect={false} /><Cell label={t("ماذا حدث؟", "What happened?")} value={body} onChangeText={setBody} error={bad.body} multiline maxLength={3000} /></Form>
    </Screen>
  );
}
