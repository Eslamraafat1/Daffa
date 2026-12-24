import { View } from "react-native";
import { STATUS_LABELS } from "@/contract";
import { useOnline } from "@/features/sync-strip";
import { errorText } from "@/lib/errors";
import { ApiFail } from "@/lib/fail";
import { useI18n, when } from "@/lib/i18n";
import { discardJob, retryJob, syncNow, useJobs } from "@/queue";
import { Icon } from "@/ui/icon";
import { Btn } from "@/ui/press";
import { Empty, Screen } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Lead, Paper } from "@/ui/theme";
/** The driver can always see what the server has not received, and decide about anything it refused. */
export default function Sync() {
  const { t, pick, lang } = useI18n(), jobs = useJobs(), online = useOnline();
  return (
    <Lead copy="yellow"><Screen close title={t("بانتظار الإرسال", "Waiting to send")} head={<T weight="mid">{online ? t("متصل. تُرسل الخطوات بترتيب حدوثها.", "Connected. Steps go out in the order they happened.") : t("بلا إشارة. كل شيء محفوظ على هاتفك.", "No signal. Everything is saved on your phone.")}</T>} foot={jobs.some((j) => j.state === "waiting") && online ? <Btn label={t("أرسل الآن", "Send now")} onPress={() => void syncNow()} /> : undefined}>
      {jobs.length === 0 ? <Empty title={t("كل شيء وصل", "Everything has arrived")} body={t("لا خطوات عالقة على هاتفك.", "No steps are stuck on your phone.")} /> : jobs.map((j) => (
        <Paper key={j.id} style={{ padding: 14, gap: 6 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}><Icon name={j.state === "rejected" ? "alert" : "clock"} tone={j.state === "rejected" ? "bad" : "warn"} /><T weight="bold" style={{ flex: 1 }}>{pick(STATUS_LABELS[j.body.to])}</T><Print size={18} tone="inkMuted">{j.body.at ? when(j.body.at, lang) : ""}</Print></View><Print size={22}>{j.code}</Print>
          {j.state === "rejected" ? <><T tone="bad" weight="mid">{errorText(new ApiFail(409, j.error?.code ?? "", "", j.error?.fields))}</T><View style={{ flexDirection: "row", gap: 8 }}><Btn small kind="line" label={t("أعد الإرسال", "Send again")} onPress={() => void retryJob(j.id)} style={{ flex: 1 }} /><Btn small kind="line" label={t("تجاهلها", "Discard it")} onPress={() => void discardJob(j.id)} style={{ flex: 1 }} /></View></> : null}
        </Paper>))}
    </Screen></Lead>
  );
}
