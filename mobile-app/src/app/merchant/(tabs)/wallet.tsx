import { useMutation } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
import { View } from "react-native";
import { formatMoney, minorToDecimal, parseMoney } from "@/contract";
import { Ledger } from "@/features/ledger";
import { Statements } from "@/features/statements";
import { api } from "@/lib/api";
import { useInvoices, useMe, usePayoutMethod, useWallet, type Wallet } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { iso, parcels, useI18n } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { Cell, Form } from "@/ui/form";
import { Drawer, toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { Amount } from "@/ui/amount";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";

export default function WalletScreen() {
  const { t, lang } = useI18n(), { c } = useTheme(), q = useWallet(), bills = useInvoices(), payout = usePayoutMethod(), { data: me } = useMe(), w = q.data, owes = !!w && w.readyMinor < 0, [pay, setPay] = useState(false), sum = (n: number) => iso(formatMoney(n, w!.currency, lang));
  return (
    <Screen tab title={t("محفظتك", "Your wallet")} onRefresh={() => { void q.refetch(); void bills.refetch(); }} refreshing={q.isRefetching && !q.isPending} head={w ? <View style={{ gap: 12 }}>
      <View><T weight="mid" tone="inkMuted">{owes ? t("مستحق عليك لدفّة", "You owe Daffa") : t("جاهز للتحويل إليك", "Ready to transfer to you")}</T><Amount size={46}>{sum(Math.abs(w.readyMinor))}</Amount></View>
      <View style={{ flexDirection: "row", gap: 24, borderTopWidth: 1.5, borderColor: c.onCopy, paddingTop: 10 }}><View style={{ flex: 1 }}><T kind="label">{t("مع السائقين الآن", "With drivers now")}</T><T weight="bold" size={18}>{sum(w.withDriversMinor)}</T></View><View style={{ flex: 1 }}><T kind="label">{t("تحويل في الطريق", "Transfer on its way")}</T><T weight="bold" size={18}>{sum(w.pendingPayoutMinor)}</T></View></View>
    </View> : undefined}>
      <State q={q}>{w ? <>
        {owes && me?.role === "merchant_owner" ? <Btn icon="cash" label={t("سدّد المستحق", "Pay what you owe")} onPress={() => setPay(true)} /> : null}
        {payout.data && !payout.data.method ? <Btn kind="line" icon="wallet" label={t("حدد أين نحوّل مستحقاتك", "Tell us where to send your payouts")} onPress={() => router.push("/payout")} /> : null}
        <Section title={t("كشوف التحويل", "Payout statements")}>{w.payouts.length ? <Statements payouts={w.payouts} /> : <Empty title={t("لا كشوف بعد", "No statements yet")} body={t("مع كل تحويل يصلك كشف يبيّن ما حصّلناه وما خصمناه.", "Each transfer comes with a statement of what we collected and what we charged.")} />}</Section>
        {bills.data?.length ? <Section title={t("فواتير الشحن", "Shipping invoices")}><Paper>{bills.data.map((b, i) => <View key={b.id} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingHorizontal: 14, minHeight: 60, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><View style={{ flex: 1 }}><Print size={20}>{b.number}</Print><T kind="label">{new Intl.DateTimeFormat(lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { month: "long", year: "numeric" }).format(new Date(b.periodStart))}{lang === "ar" ? "، " : ", "}{parcels(b.orderCount, lang)}</T></View><T weight="bold">{iso(formatMoney(b.totalMinor, b.currency, lang))}</T></View>)}</Paper></Section> : null}
        {w.lines.length ? <Section title={t("كل حركة", "Every entry")}><Ledger lines={w.lines} /></Section> : null}
        <TopUp key={String(pay)} open={pay} onClose={() => setPay(false)} w={w} />
      </> : null}</State>
    </Screen>
  );
}
type Started = { id: string; provider: string; redirectUrl: string };
/** Payment happens on the provider's own page. Without a provider key the server answers "local", and this is shown as a sandbox. */
function TopUp({ open, onClose, w }: { open: boolean; onClose: () => void; w: Wallet }) {
  const { t, lang } = useI18n(), [amount, setAmount] = useState(minorToDecimal(Math.abs(w.readyMinor), w.currency)), [key] = useState(() => randomUUID()), minor = parseMoney(amount, w.currency), [started, setStarted] = useState<Started | null>(null);
  const fresh = () => { void queryClient.invalidateQueries({ queryKey: ["wallet"] }); void queryClient.invalidateQueries({ queryKey: ["overview"] }); };
  const begin = useMutation({ mutationFn: () => api<Started>("POST", "/merchant/topup", { body: { amountMinor: minor, locale: lang }, key }), onSuccess: async (r) => { if (r.provider === "local") { setStarted(r); return; } await WebBrowser.openBrowserAsync(r.redirectUrl); fresh(); onClose(); } });
  const finish = useMutation({ mutationFn: () => api("POST", `/payments/sandbox/${started!.id}`), onSuccess: () => { feel.ok(); fresh(); toast(t("سُجّل السداد", "Payment recorded")); onClose(); } });
  return (
    <Drawer open={open} onClose={onClose} title={started ? t("دفع تجريبي", "Sandbox payment") : t("سدّد المستحق", "Pay what you owe")}>
      {started ? <><T>{t("لا مزوّد دفع مفعّل على هذا الخادم، فلن يُخصم مال حقيقي. اضغط لتجربة السداد.", "No payment provider is set up on this server, so no real money moves. Press to try the flow.")}</T><Btn label={t(`أكمل دفع ${iso(formatMoney(minor ?? 0, w.currency, lang))} تجريبيًا`, `Complete a test payment of ${formatMoney(minor ?? 0, w.currency, lang)}`)} busy={finish.isPending} onPress={() => finish.mutate()} /></>
        : <><Form><Cell label={t("المبلغ", "Amount")} value={amount} onChangeText={setAmount} ltr print keyboardType="decimal-pad" /></Form><Btn label={t("تابع إلى الدفع", "Continue to payment")} disabled={!minor || minor < 100} busy={begin.isPending} onPress={() => begin.mutate()} /></>}
      {begin.error || finish.error ? <T tone="bad" weight="mid">{errorText(begin.error ?? finish.error)}</T> : null}
    </Drawer>
  );
}
