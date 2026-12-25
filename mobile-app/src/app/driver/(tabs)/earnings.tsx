import { router } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { formatMoney } from "@/contract";
import { Ledger } from "@/features/ledger";
import { Statements } from "@/features/statements";
import { useEarnings, usePayoutMethod, type Earnings } from "@/lib/data";
import { lastDays } from "@/lib/days";
import { feel } from "@/lib/feel";
import { iso, parcels, plural, useI18n, when } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { Amount } from "@/ui/amount";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";

export default function EarningsScreen() {
  const { t, lang } = useI18n(), q = useEarnings(), payout = usePayoutMethod(), e = q.data;
  return (
    <Screen tab onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending} title={t("أرباحك", "Your earnings")} head={e ? <View><T weight="mid" tone="inkMuted">{t("رصيدك لدى دفّة", "Your balance with Daffa")}</T><Amount size={46}>{iso(formatMoney(e.balanceMinor, e.currency, lang))}</Amount><T weight="mid">{t(`${plural(e.completed, "ar", ["تسليم واحد", "تسليمان", "تسليمات", "تسليمًا"], ["", ""])} منذ البداية، والتزامك ${Math.round(e.reliability / 10)}%`, `${e.completed} deliveries so far, ${Math.round(e.reliability / 10)}% reliability`)}</T></View> : undefined}>
      <State q={q}>{e ? <>
        {payout.data && !payout.data.method ? <Btn kind="line" icon="wallet" label={t("حدد أين نحوّل مستحقاتك", "Tell us where to send your payouts")} onPress={() => router.push("/payout")} /> : null}
        <Section title={t("آخر 14 يومًا", "Last 14 days")}><Days e={e} /></Section>
        <Section title={t("تحويلاتك", "Your payouts")}>{e.payouts.length ? <Statements payouts={e.payouts} driver /> : <Empty title={t("لا تحويلات بعد", "No payouts yet")} body={t("تجمع دفّة أرباحك وتحوّلها دفعة واحدة. تظهر كل دفعة هنا بكشفها.", "Daffa pays your earnings in one transfer. Each one appears here with its statement.")} />}</Section>
        {e.lines.length ? <Section title={t("كل حركة", "Every entry")}><Ledger lines={e.lines} /></Section> : null}
        <View style={{ flexDirection: "row", gap: 10 }}><Btn kind="line" icon="clock" label={t("السجل", "History")} onPress={() => router.push("/driver/history")} style={{ flex: 1 }} /><Btn kind="line" icon="cash" label={t("النقد معك", "Cash in hand")} onPress={() => router.push("/driver/cash")} style={{ flex: 1 }} /></View>
      </> : null}</State>
    </Screen>
  );
}
/** One bar per day. The chosen day reads out above, so no bar needs its own number. */
function Days({ e }: { e: Earnings }) {
  const { c } = useTheme(), { t, lang } = useI18n(), days = lastDays(e.daily, 14), max = Math.max(1, ...days.map((d) => d.earnedMinor)), best = days.reduce((a, d, i) => (d.earnedMinor > 0 ? i : a), days.length - 1), [on, setOn] = useState(best), d = days[on]!;
  return (
    <Paper style={{ padding: 16, gap: 12 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" }} accessibilityLiveRegion="polite"><T kind="title" size={24}>{iso(formatMoney(d.earnedMinor, e.currency, lang))}</T><T kind="small">{when(`${d.day}T12:00:00Z`, lang, "date")} · {parcels(d.count, lang)}</T></View>
      <View style={{ flexDirection: "row", alignItems: "flex-end", height: 116, borderBottomWidth: 2, borderColor: c.ink }}>
        {days.map((x, i) => <Pressable key={x.day} onPress={() => { feel.tap(); setOn(i); }} accessibilityRole="button" accessibilityState={{ selected: i === on }} accessibilityLabel={`${when(`${x.day}T12:00:00Z`, lang, "date")}: ${formatMoney(x.earnedMinor, e.currency, lang)}`} style={{ flex: 1, height: "100%", justifyContent: "flex-end", paddingHorizontal: 2 }}><View style={{ height: x.earnedMinor ? Math.max(6, (x.earnedMinor / max) * 108) : 3, backgroundColor: x.earnedMinor ? (i === on ? c.carbon : c.yellow) : c.line, borderTopStartRadius: 2, borderTopEndRadius: 2 }} /></Pressable>)}
      </View>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}><Print size={17} tone="inkMuted">{when(`${days[0]!.day}T12:00:00Z`, lang, "date")}</Print><T kind="small">{t("اليوم", "Today")}</T></View>
    </Paper>
  );
}
