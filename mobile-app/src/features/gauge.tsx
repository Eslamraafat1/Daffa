import { View } from "react-native";
import { formatMoney } from "@/contract";
import type { CashInfo } from "@/lib/data";
import { iso, useI18n } from "@/lib/i18n";
import { T } from "@/ui/text";
import { useTheme } from "@/ui/theme";

/** Cash held against the limit, as a punched tape: each filled hole is a twentieth of the limit. */
export function CashGauge({ cash }: { cash: CashInfo }) {
  const { c } = useTheme(), { t, lang } = useI18n(), n = Math.min(20, Math.ceil(cash.usedBps / 500)), tone = cash.level === "ok" ? c.ink : cash.level === "near" ? c.warn : c.bad;
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={t(`معك ${formatMoney(cash.heldMinor, cash.currency, lang)} من حد ${formatMoney(cash.limitMinor, cash.currency, lang)}`, `Holding ${formatMoney(cash.heldMinor, cash.currency, lang)} of ${formatMoney(cash.limitMinor, cash.currency, lang)}`)}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline", gap: 10 }}><T kind="title" size={26}>{iso(formatMoney(cash.heldMinor, cash.currency, lang))}</T><T kind="small">{t("الحد", "Limit")} {iso(formatMoney(cash.limitMinor, cash.currency, lang))}</T></View>
      <View style={{ flexDirection: "row", gap: 3 }}>{Array.from({ length: 20 }, (_, i) => <View key={i} style={{ flex: 1, height: 14, borderWidth: 1.5, borderColor: i < n ? tone : c.line, backgroundColor: i < n ? tone : "transparent" }} />)}</View>
      {cash.level === "ok" ? null : <T kind="small" weight="mid" tone={cash.level === "near" ? "warn" : "bad"}>{cash.level === "near" ? t("اقتربت من الحد. سلّم النقد اليوم.", "Close to your limit. Hand over the cash today.") : t("بلغت الحد. لن تصلك طلبات تحصيل حتى تسلّم النقد.", "At your limit. No cash orders until you hand it over.")}</T>}
    </View>
  );
}
