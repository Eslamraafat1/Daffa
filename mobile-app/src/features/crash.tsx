import type { ErrorBoundaryProps } from "expo-router";
import { View } from "react-native";
import { useI18n } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { T } from "@/ui/text";
import { useTheme } from "@/ui/theme";
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const { t } = useI18n(), { c } = useTheme();
  return <View style={{ flex: 1, justifyContent: "center", padding: 24, gap: 14, backgroundColor: c.bg }}><T kind="title">{t("تعطّلت هذه الشاشة", "This screen stopped working")}</T><T tone="inkMuted">{t("بياناتك محفوظة. افتحها من جديد.", "Your data is safe. Open it again.")}</T><Btn label={t("افتح الشاشة", "Open the screen")} onPress={() => void retry()} /></View>;
}
