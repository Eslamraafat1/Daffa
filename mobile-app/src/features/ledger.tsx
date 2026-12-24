import { useState } from "react";
import { View } from "react-native";
import { formatMoney } from "@/contract";
import type { Line } from "@/lib/data";
import { iso, useI18n, when } from "@/lib/i18n";
import { LINE_LABELS } from "@/lib/labels";
import { Tap } from "@/ui/press";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export function Ledger({ lines }: { lines: Line[] }) {
  const { c } = useTheme(), { t, lang, pick } = useI18n(), [n, setN] = useState(8);
  return (
    <Paper>
      {lines.slice(0, n).map((l, i) => <View key={l.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, minHeight: 58, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><View style={{ flex: 1, minWidth: 0 }}><T weight="mid">{pick(LINE_LABELS[l.kind] ?? { ar: l.kind, en: l.kind })}</T><Print size={17} tone="inkMuted" numberOfLines={1}>{`${l.memo ? `${l.memo} · ` : ""}${when(l.at, lang, "date")}`}</Print></View><T weight="bold" tone={l.amountMinor > 0 ? "ok" : "ink"}>{iso(`${l.amountMinor > 0 ? "+" : ""}${formatMoney(l.amountMinor, l.currency, lang)}`)}</T></View>)}
      {lines.length > n ? <Tap onPress={() => setN(n + 20)} style={{ minHeight: 52, alignItems: "center", justifyContent: "center", borderTopWidth: 1, borderColor: c.line }}><T weight="bold" tone="carbon">{t("اعرض المزيد", "Show more")}</T></Tap> : null}
    </Paper>
  );
}
