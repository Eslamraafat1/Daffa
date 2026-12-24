import { useState } from "react";
import { View } from "react-native";
import Animated, { LinearTransition, useReducedMotion } from "react-native-reanimated";
import { formatMoney } from "@/contract";
import type { Payout } from "@/lib/data";
import { iso, parcels, useI18n, when } from "@/lib/i18n";
import { Icon } from "@/ui/icon";
import { Tap } from "@/ui/press";
import { Print, T } from "@/ui/text";
import { Field, useTheme, type Copy } from "@/ui/theme";
import { TearLine } from "@/ui/perf";

const PEEK = 62, CARD = 184;
/** Statements filed one behind another. Tapping one pulls it out of the stack. */
export function Statements({ payouts, driver }: { payouts: Payout[]; driver?: boolean }) {
  const { t, lang } = useI18n(), { c, lead } = useTheme(), still = useReducedMotion(), [open, setOpen] = useState(0), mine: Copy = lead;
  return (
    <View>
      {payouts.slice(0, 12).map((p, i) => { const on = open === i, copy: Copy = i % 2 ? "carbon" : mine, sum = iso(formatMoney(p.amountMinor, p.currency, lang)), state = p.status === "paid" ? t("حُوّل", "Paid") : p.status === "failed" ? t("تعذّر", "Failed") : t("قيد التحويل", "On its way"); return (
        <Animated.View key={p.id} layout={still ? undefined : LinearTransition.duration(280)} style={{ marginTop: i === 0 ? 0 : open === i - 1 ? 10 : PEEK - CARD, zIndex: i }}>
          <Tap onPress={() => setOpen(i)} accessibilityState={{ expanded: on }} accessibilityLabel={`${sum}. ${state}. ${when(p.paidAt ?? p.createdAt, lang, "date")}`} style={{ opacity: 1 }}>
            <Field copy={copy} style={{ height: CARD, borderRadius: 3, borderTopWidth: 1.5, borderColor: c.bg, overflow: "hidden" }}>
              <View style={{ height: PEEK, flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 16 }}><T kind="title" size={22}>{sum}</T><View style={{ alignItems: "flex-end" }}><Print size={19}>{when(p.paidAt ?? p.createdAt, lang, "date")}</Print></View></View>
              <TearLine hole={c.bg} />
              <View style={{ paddingHorizontal: 16, gap: 8, paddingTop: 4 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}><Icon name={p.status === "paid" ? "check" : p.status === "failed" ? "alert" : "clock"} size={18} weight={2.6} /><T weight="bold">{state}</T><View style={{ flex: 1 }} />{p.reference ? <Print size={19}>{p.reference}</Print> : null}</View>
                {driver ? <T>{t(`أجرك عن ${parcels(p.statement.orderIds.length, lang, "after")}`, `Your pay for ${parcels(p.statement.orderIds.length, lang)}`)}</T> : <View style={{ flexDirection: "row", gap: 22 }}><View><T kind="label">{t("حصّلنا لك", "Collected for you")}</T><T weight="bold">{iso(formatMoney(p.statement.codMinor, p.currency, lang))}</T></View><View><T kind="label">{t("أجور الشحن", "Shipping fees")}</T><T weight="bold">{iso(formatMoney(p.statement.feesMinor, p.currency, lang))}</T></View><View><T kind="label">{t("الطرود", "Parcels")}</T><T weight="bold">{p.statement.orderIds.length}</T></View></View>}
              </View>
            </Field>
          </Tap>
        </Animated.View>); })}
    </View>
  );
}
