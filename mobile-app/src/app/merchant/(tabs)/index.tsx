import { router, type Href } from "expo-router";
import { View } from "react-native";
import { formatMoney, type OrderStatus } from "@/contract";
import { OrderStub } from "@/features/waybill";
import { useInbox, useMe, useOrders, useOverview } from "@/lib/data";
import { draft } from "@/lib/draft";
import { iso, plural, useI18n } from "@/lib/i18n";
import { Icon } from "@/ui/icon";
import { TearLine } from "@/ui/perf";
import { Btn, IconBtn, Tap } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";

const WAITING: OrderStatus[] = ["confirmed", "offering", "assigned"], ROAD: OrderStatus[] = ["picked_up", "in_transit", "out_for_delivery", "rescheduled"], BACK: OrderStatus[] = ["returning"];
export default function MerchantHome() {
  const { t, lang } = useI18n(), { c } = useTheme(), { data: me } = useMe(), over = useOverview(), open = useOrders({ status: "open", limit: 6 }), inbox = useInbox(), started = draft.useValue((d) => d.recipientName), o = over.data;
  const rows = open.data?.pages[0]?.items ?? [], stuck = o?.byStatus.delivery_failed ?? 0, sum = (l: OrderStatus[]) => l.reduce((n, s) => n + (o?.byStatus[s] ?? 0), 0);
  const refresh = () => { void over.refetch(); void open.refetch(); };
  return (
    <Screen tab onRefresh={refresh} refreshing={over.isRefetching && !over.isPending} head={
      <View style={{ gap: 12 }}>
        <View style={{ flexDirection: "row", alignItems: "center" }}><T kind="head" numberOfLines={1} style={{ flex: 1 }}>{me?.merchant?.name}</T><IconBtn name="scan" label={t("امسح بوليصة", "Scan a waybill")} onPress={() => router.push("/scan")} /><IconBtn name="bell" label={t("الإشعارات", "Notifications")} badge={!!inbox.data?.unread} onPress={() => router.push("/inbox")} /></View>
        <Blank started={started} />
      </View>}>
      <State q={over}>{o ? <>
        {stuck ? <Tap onPress={() => router.push("/merchant/returns")}><View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 2, borderColor: c.bad, borderRadius: 3, padding: 14, backgroundColor: c.surface }}><Icon name="alert" tone="bad" size={26} /><View style={{ flex: 1 }}><T weight="bold">{t(`${plural(stuck, "ar", ["شحنة لم تُسلَّم", "شحنتان لم تُسلَّما", "شحنات لم تُسلَّم", "شحنة لم تُسلَّم"], ["", ""])}، وتنتظر قرارك`, `${plural(stuck, "en", ["", "", "", ""], ["parcel wasn't", "parcels weren't"])} delivered. Your call`)}</T><T kind="small">{t("أعد المحاولة أو أرجعها إليك", "Try again or have them returned")}</T></View><Icon name="chevron" /></View></Tap> : null}
        <Paper style={{ flexDirection: "row" }}>
          <Count n={sum(WAITING)} label={t("تنتظر السائق", "Awaiting driver")} to="/merchant/orders?f=confirmed" /><Count n={sum(ROAD)} label={t("على الطريق", "On the road")} to="/merchant/orders" /><Count n={sum(BACK)} label={t("عائدة إليك", "Coming back")} to="/merchant/returns" last />
        </Paper>
        <Tap onPress={() => router.navigate("/merchant/wallet")} accessibilityHint={t("يفتح المحفظة", "Opens the wallet")}><Paper style={{ padding: 16, flexDirection: "row", alignItems: "center", gap: 12 }}><View style={{ flex: 1 }}><T kind="small" weight="mid">{o.wallet.readyMinor >= 0 ? t("جاهز للتحويل إليك", "Ready to transfer to you") : t("مستحق عليك", "You owe")}</T><T kind="title" tone={o.wallet.readyMinor < 0 ? "bad" : "ink"}>{iso(formatMoney(Math.abs(o.wallet.readyMinor), o.wallet.currency, lang))}</T>{o.wallet.withDriversMinor > 0 ? <T kind="small">{t(`ومع السائقين ${iso(formatMoney(o.wallet.withDriversMinor, o.wallet.currency, lang))}`, `Plus ${formatMoney(o.wallet.withDriversMinor, o.wallet.currency, lang)} with drivers`)}</T> : null}</View><Icon name="chevron" /></Paper></Tap>
      </> : null}</State>
      <Section title={t("شحنات مفتوحة", "Open parcels")} aside={rows.length ? <Tap onPress={() => router.navigate("/merchant/orders")} style={{ minHeight: 44, justifyContent: "center" }}><T weight="bold" tone="carbon">{t("كلها", "See all")}</T></Tap> : undefined}>
        <State q={open} empty={rows.length ? undefined : <Empty title={t("لا شيء على الطريق", "Nothing on the road")} body={t("كل ما شحنته وصل. اكتب بوليصة جديدة حين تكون جاهزًا.", "Everything you shipped has arrived. Write a new waybill when you're ready.")} />}>{rows.map((r) => <OrderStub key={r.id} o={r} href={`/order/${r.id}`} />)}</State>
      </Section>
    </Screen>
  );
}
/** The next waybill lies blank on the desk, ready to be written on. */
function Blank({ started }: { started: string }) {
  const { t } = useI18n(), { c } = useTheme(), go = () => router.push("/merchant/new");
  return (
    <Paper>
      <Tap onPress={go} accessibilityLabel={t("اكتب بوليصة جديدة", "Write a new waybill")}>
        <View style={{ padding: 16, paddingBottom: 6, gap: 12 }}>
          <T kind="title">{started ? t("أكمل البوليصة", "Finish the waybill") : t("إلى أين الطرد؟", "Where is it going?")}</T>
          <Written label={t("المستلم", "Recipient")} value={started} /><Written label={t("العنوان", "Address")} />
        </View>
      </Tap>
      <TearLine hole={c.pink} />
      <View style={{ padding: 14, paddingTop: 2 }}><Btn icon="doc" label={started ? t("أكمل من حيث توقفت", "Continue where you stopped") : t("اكتب بوليصة جديدة", "Write a new waybill")} onPress={go} /></View>
    </Paper>
  );
}
function Written({ label, value }: { label: string; value?: string }) { const { c } = useTheme(); return <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}><T kind="small" weight="mid">{label}</T><View style={{ flex: 1, borderBottomWidth: 1.5, borderStyle: "dashed", borderColor: c.line, minHeight: 28 }}>{value ? <T weight="bold" numberOfLines={1}>{value}</T> : null}</View></View>; }
function Count({ n, label, to, last }: { n: number; label: string; to: Href; last?: boolean }) { const { c } = useTheme(); return <Tap onPress={() => router.push(to)} accessibilityLabel={`${label}: ${n}`} style={{ flex: 1, padding: 12, minHeight: 84, borderEndWidth: last ? 0 : 1, borderColor: c.line }}><T kind="title" size={30} tone={n ? "ink" : "inkMuted"}>{n}</T><T kind="label">{label}</T></Tap>; }
