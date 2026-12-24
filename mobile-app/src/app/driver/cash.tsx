import { View } from "react-native";
import { formatMoney } from "@/contract";
import { CashGauge } from "@/features/gauge";
import { useCash } from "@/lib/data";
import { iso, useI18n, when } from "@/lib/i18n";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export default function CashScreen() {
  const { t, lang } = useI18n(), { c } = useTheme(), q = useCash(), held = q.data?.collections.filter((x) => x.status === "held") ?? [], past = q.data?.collections.filter((x) => x.status !== "held") ?? [];
  const list = (rows: typeof held) => <Paper>{rows.map((r, i) => <View key={r.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, minHeight: 58, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><View style={{ flex: 1 }}><Print size={20}>{r.code}</Print><T kind="label">{when(r.at, lang)}{r.status === "held" ? "" : ` · ${r.status === "deposited" ? t("سُلّم", "Handed over") : t("سُوّي", "Settled")}`}</T></View><T weight="bold">{iso(formatMoney(r.amountMinor, q.data!.currency, lang))}</T></View>)}</Paper>;
  return (
    <Screen title={t("النقد معك", "Cash in hand")} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending} head={q.data ? <CashGauge cash={q.data} /> : undefined}>
      <State q={q}>
        <T>{t("هذا المال للتجار. سلّمه لمكتب دفّة، ويُسجَّل باسمك فور عدّه.", "This money belongs to merchants. Hand it to the Daffa office; it's recorded as soon as it's counted.")}</T>
        {held.length ? <Section title={t("ما تحمله الآن", "What you're holding")}>{list(held)}</Section> : <Empty title={t("لا نقد معك", "No cash on you")} body={t("كل ما حصّلته تم تسليمه.", "Everything you collected has been handed over.")} />}
        {past.length ? <Section title={t("سلّمته سابقًا", "Handed over before")}>{list(past)}</Section> : null}
      </State>
    </Screen>
  );
}
