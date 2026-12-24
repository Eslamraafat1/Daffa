import { useMutation, useQuery } from "@tanstack/react-query";
import Constants from "expo-constants";
import { Redirect } from "expo-router";
import { useState } from "react";
import { Linking } from "react-native";
import type { Me } from "@/contract";
import { Menu } from "@/features/menu";
import { leave } from "@/features/session";
import { LangPick, ThemePick } from "@/features/toggles";
import { api } from "@/lib/api";
import { useMe } from "@/lib/data";
import { brand } from "@/contract/brand";
import { errorText } from "@/lib/errors";
import { iso, plural, useI18n } from "@/lib/i18n";
import { enablePush, pushAllowed, pushAvailable } from "@/lib/push";
import { queryClient } from "@/lib/query";
import { useJobs } from "@/queue";
import { Cell, Form } from "@/ui/form";
import { Confirm, toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { Screen } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Lead } from "@/ui/theme";
export default function Profile() {
  const { data: me } = useMe(); if (me === null) return <Redirect href="/" />; if (!me) return null;
  return <Lead copy={me.role === "driver" ? "yellow" : me.merchant ? "pink" : "carbon"}><Account me={me} /></Lead>;
}
function Account({ me }: { me: Me }) {
  const { t, lang } = useI18n(), jobs = useJobs(), [name, setName] = useState(me.name), [out, setOut] = useState(false), [busy, setBusy] = useState(false), push = useQuery({ queryKey: ["push-allowed"], queryFn: pushAllowed, staleTime: 0 }), viaPhone = me.email.endsWith(`@phone.${brand.domain}`), clean = name.trim();
  const save = useMutation({ mutationFn: () => api<Me>("PATCH", "/me", { body: { name: clean } }), onSuccess: (m) => { queryClient.setQueryData(["me"], m); toast(t("حُفظ الاسم", "Name saved")); }, onError: (e) => toast(errorText(e), true) });
  const notify = async () => { if (await enablePush().catch(() => false)) void push.refetch(); else void Linking.openSettings().catch(() => undefined); };
  const n = plural(jobs.length, lang, ["خطوة واحدة", "خطوتان", "خطوات", "خطوة"], ["step", "steps"]);
  return (
    <Screen title={t("حسابي", "My account")} head={<><T kind="title" numberOfLines={2}>{me.name}</T>{viaPhone ? null : <T weight="mid">{iso(me.email)}</T>}{me.phone ? <Print size={22}>{me.phone}</Print> : null}</>}>
      <Form><Cell label={t("الاسم", "Name")} value={name} onChangeText={setName} autoComplete="name" after={clean !== me.name && clean.length > 1 ? <Btn small label={t("احفظ", "Save")} busy={save.isPending} onPress={() => save.mutate()} /> : undefined} /></Form>
      <Form><LangPick /><ThemePick /></Form>
      <Menu items={[
        ...(pushAvailable ? [{ icon: "bell" as const, label: t("إشعارات الهاتف", "Phone notifications"), sub: push.data ? t("مفعّلة", "On") : t("متوقفة. اضغط لتفعيلها", "Off. Press to turn on"), onPress: () => void notify() }] : []),
        { icon: "shield", label: t("الخصوصية", "Privacy"), to: "/legal/privacy" }, { icon: "doc", label: t("الشروط", "Terms"), to: "/legal/terms" }, { icon: "chat", label: t("محادثة الدعم", "Support chat"), to: "/support" },
      ]} />
      <Menu items={[{ icon: "exit", label: t("اخرج من الحساب", "Sign out"), onPress: () => setOut(true) }, { icon: "trash", label: t("احذف حسابي", "Delete my account"), to: "/delete-account", bad: true }]} />
      <T kind="small" center>{`${brand.name[lang]} ${iso(Constants.expoConfig?.version ?? "")}`}</T>
      <Confirm open={out} onClose={() => setOut(false)} busy={busy} onYes={() => { setBusy(true); void leave(); }} title={t("تخرج من الحساب؟", "Sign out?")} body={jobs.length ? t(`على هاتفك ${n} لم تصل إلينا بعد. تبقى محفوظة وتُرسل حين تدخل بالحساب نفسه.`, `${n} on this phone haven't reached us yet. They stay saved and will be sent when you sign in to this account again.`) : me.driver?.online ? t("تنتهي ورديتك ويتوقف تتبع موقعك.", "Your shift ends and location sharing stops.") : t("تحتاج بريدك أو هاتفك لتدخل من جديد.", "You'll need your email or phone to sign in again.")} yes={t("اخرج", "Sign out")} no={t("ابقَ", "Stay")} />
    </Screen>
  );
}
