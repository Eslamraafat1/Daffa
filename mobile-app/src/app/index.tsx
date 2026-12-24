import { Redirect } from "expo-router";
import { View } from "react-native";
import { homeOf } from "@/features/session";
import { useMe } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { prefs } from "@/lib/prefs";
import { Loader } from "@/ui/mark";
import { Btn } from "@/ui/press";
import { T } from "@/ui/text";
import { useTheme } from "@/ui/theme";

export default function Gate() {
  const seen = prefs.useValue((p) => p.onboarded), me = useMe(), { t } = useI18n(), { c } = useTheme();
  if (!seen) return <Redirect href="/onboarding" />;
  if (me.data === null) return <Redirect href="/sign-in" />;
  if (me.data) return <Redirect href={homeOf(me.data)} />;
  return <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24, gap: 18, backgroundColor: c.bg }}>{me.error ? <><T center>{errorText(me.error)}</T><Btn label={t("أعد المحاولة", "Try again")} onPress={() => void me.refetch()} /></> : <Loader label={t("نفتح حسابك", "Opening your account")} />}</View>;
}
