import { onlineManager } from "@tanstack/react-query";
import { router } from "expo-router";
import { useSyncExternalStore } from "react";
import { View } from "react-native";
import { plural, useI18n } from "@/lib/i18n";
import { useJobs } from "@/queue";
import { Icon } from "@/ui/icon";
import { Tap } from "@/ui/press";
import { T } from "@/ui/text";
import { useTheme } from "@/ui/theme";

export const useOnline = () => useSyncExternalStore((f) => onlineManager.subscribe(f), () => onlineManager.isOnline(), () => true);
/** Appears only when there is something to know: no signal, steps waiting to be sent, or a step the server refused. */
export function SyncStrip() {
  const jobs = useJobs(), online = useOnline(), { t, lang } = useI18n(), { c } = useTheme(), bad = jobs.filter((j) => j.state === "rejected").length;
  if (online && !jobs.length) return null;
  const n = plural(jobs.length, lang, ["خطوة واحدة", "خطوتان", "خطوات", "خطوة"], ["step", "steps"]);
  const text = bad ? t("خطوة تحتاج مراجعتك", "A step needs your attention") : jobs.length ? (online ? t(`نرسل ${n}`, `Sending ${n}`) : t(`بلا إشارة. ${n} محفوظة وستُرسل بالترتيب`, `No signal. ${n} saved, will send in order`)) : t("بلا إشارة. تعرض آخر بيانات محفوظة", "No signal. Showing saved data");
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>
      <Tap onPress={() => router.push("/sync")} disabled={!jobs.length} accessibilityLiveRegion="polite" accessibilityLabel={text} style={{ opacity: 1, borderWidth: 1.5, borderColor: bad ? c.bad : c.warn, borderRadius: 3, minHeight: 46, paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 10, backgroundColor: c.surface }}>
        <Icon name={bad ? "alert" : "cloud"} tone={bad ? "bad" : "warn"} size={20} /><T size={14.5} weight="mid" style={{ flex: 1 }}>{text}</T>{jobs.length ? <Icon name="chevron" size={16} /> : null}
      </Tap>
    </View>
  );
}
