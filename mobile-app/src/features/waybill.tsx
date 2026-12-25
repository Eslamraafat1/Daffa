import { router, type Href } from "expo-router";
import { useRef, type ReactNode } from "react";
import { StyleSheet, View, type ViewInstance } from "react-native";
import { formatMoney, STATUS_LABELS, type OrderDTO, type OrderEventDTO, type OrderStatus } from "@/contract";
import { iso, kg, km, useI18n, when } from "@/lib/i18n";
import { SERVICE_LABELS } from "@/lib/labels";
import type { Local } from "@/queue/outbox";
import { Barcode } from "@/ui/barcode";
import { Icon, type IconName } from "@/ui/icon";
import { remember } from "@/ui/morph";
import { TearLine } from "@/ui/perf";
import { Tap } from "@/ui/press";
import { Amount } from "@/ui/amount";
import { Print, T } from "@/ui/text";
import { Field, Paper, useTheme, type Colors, type Copy } from "@/ui/theme";

const LOOK: Record<OrderStatus, [IconName, keyof Colors]> = {
  draft: ["doc", "inkMuted"], confirmed: ["check", "carbon"], offering: ["search", "carbon"], assigned: ["user", "carbon"], picked_up: ["parcel", "carbon"], in_transit: ["route", "carbon"], out_for_delivery: ["van", "carbon"],
  delivered: ["check", "ok"], delivery_failed: ["alert", "bad"], rescheduled: ["clock", "warn"], returning: ["returns", "warn"], returned: ["returns", "inkMuted"], cancelled: ["close", "inkMuted"],
};
export function Status({ status, unsynced, size = 14.5 }: { status: OrderStatus; unsynced?: boolean; size?: number }) {
  const { pick, t } = useI18n(), [icon, tone] = LOOK[status];
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1 }}><Icon name={icon} size={size + 3} tone={tone} weight={2.2} /><T size={size} weight="bold" tone={tone} numberOfLines={1} style={{ flexShrink: 1 }}>{pick(STATUS_LABELS[status])}</T>{unsynced ? <Icon name="cloud" size={size + 2} tone="warn" /> : null}{unsynced ? <T kind="label" tone="warn">{t("لم تُرسل بعد", "Not sent yet")}</T> : null}</View>;
}
/** One order in a list: the waybill's body with its tear-off stub. */
export function OrderStub({ o, href, showStatus = true }: { o: Local<OrderDTO>; href: Href; showStatus?: boolean }) {
  const { c } = useTheme(), { lang, pick, t } = useI18n(), ref = useRef<ViewInstance>(null), money = o.codMinor > 0;
  return (
    <View ref={ref} collapsable={false}>
      <Tap onPress={() => remember(o.id, ref.current, () => router.push(href))} accessibilityLabel={`${o.recipientName}, ${pick(STATUS_LABELS[o.status])}, ${o.code}`}>
        <Paper style={st.stub}>
          <View style={{ flex: 1, padding: 14, gap: 3, minWidth: 0 }}>
            <T kind="head" size={17} numberOfLines={1}>{o.recipientName}</T>
            <T kind="small" numberOfLines={1}>{pick({ ar: o.cityAr, en: o.cityEn })}{lang === "ar" ? "، " : ", "}{o.addressLine}</T>
            {showStatus ? <Status status={o.status} unsynced={o.unsynced} /> : null}
          </View>
          <View style={[st.tear, { borderColor: c.line }]}><View style={[st.hole, { top: -8, backgroundColor: c.bg }]} /><View style={[st.hole, { bottom: -8, backgroundColor: c.bg }]} /></View>
          <View style={st.end}><Print size={17} numberOfLines={1}>{o.code.slice(-5)}</Print><Amount kind="body" size={15} weight="bold" center>{money ? iso(formatMoney(o.codMinor, o.currency, lang)) : t("مدفوع", "Prepaid")}</Amount><T kind="label" center>{money ? t("تحصيل", "Collect") : ""}</T></View>
        </Paper>
      </Tap>
    </View>
  );
}
export function Box({ label, children, grow = 1, last, end }: { label: string; children: ReactNode; grow?: number; last?: boolean; end?: boolean }) {
  const { c } = useTheme();
  return <View style={{ flexGrow: grow, flexBasis: 0, paddingHorizontal: 14, paddingVertical: 9, borderEndWidth: last ? 0 : 1, borderColor: c.line, gap: 1, minWidth: 0 }}><T kind="label" end={end}>{label}</T>{children}</View>;
}
export function BoxRow({ children, first }: { children: ReactNode; first?: boolean }) { const { c } = useTheme(); return <View style={{ flexDirection: "row", borderTopWidth: first ? 0 : 1, borderColor: c.line }}>{children}</View>; }
export type Bill = Pick<OrderDTO, "recipientName" | "recipientPhone" | "cityAr" | "cityEn" | "addressLine" | "landmark" | "nationalAddress" | "pickupLabel" | "pickupLine" | "contents" | "weightG" | "codMinor" | "currency" | "service"> & { code?: string; distanceM?: number; notes?: string | null };
/** The full form, printed in the party's colour along the top edge. */
export function Waybill({ o, copy, hole, children }: { o: Bill; copy: Copy; hole?: string; children?: ReactNode }) {
  const { c } = useTheme(), { lang, t, pick } = useI18n();
  return (
    <Paper>
      <Field copy={copy} style={{ borderTopStartRadius: 3, borderTopEndRadius: 3, paddingHorizontal: 14, paddingVertical: 8, flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
        <T weight="bold" size={14.5}>{t("بوليصة شحن", "Waybill")}</T><T size={13} weight="mid" style={{ flexShrink: 1 }} numberOfLines={1}>{copy === "pink" ? t("نسخة التاجر", "Merchant copy") : copy === "yellow" ? t("نسخة السائق", "Driver copy") : t("نسخة دفّة", "Daffa copy")}</T>
      </Field>
      {o.code ? <View style={{ paddingHorizontal: 14, paddingTop: 14, gap: 4 }}><Barcode code={o.code} height={52} /><Print size={24} center>{o.code}</Print></View> : null}
      <BoxRow first={!o.code}><Box label={t("إلى", "To")} last><T kind="head">{o.recipientName}</T><Print size={21}>{o.recipientPhone}</Print><T>{pick({ ar: o.cityAr, en: o.cityEn })}{lang === "ar" ? "، " : ", "}{o.addressLine}</T>{o.landmark ? <T kind="small">{o.landmark}</T> : null}{o.nationalAddress ? <Print size={22}>{o.nationalAddress}</Print> : null}</Box></BoxRow>
      <BoxRow><Box label={t("من", "From")} last><T weight="mid">{o.pickupLabel}</T><T kind="small">{o.pickupLine}</T></Box></BoxRow>
      <BoxRow><Box label={t("المحتوى", "Contents")} grow={1.3}><T weight="mid" numberOfLines={2}>{o.contents}</T></Box><Box label={t("الوزن", "Weight")}><T weight="mid">{iso(kg(o.weightG, lang))}</T></Box><Box label={t("الخدمة", "Service")} last><T weight="mid" numberOfLines={1}>{pick(SERVICE_LABELS[o.service])}</T></Box></BoxRow>
      <BoxRow><Box label={t("تحصيل عند التسليم", "Collect on delivery")} grow={1.6} last={!o.distanceM}><T kind="title" size={o.codMinor > 0 ? 24 : 18}>{o.codMinor > 0 ? iso(formatMoney(o.codMinor, o.currency, lang)) : t("لا شيء، مدفوع", "Nothing, prepaid")}</T></Box>{o.distanceM ? <Box label={t("المسافة", "Distance")} last><T weight="mid">{iso(km(o.distanceM, lang))}</T></Box> : null}</BoxRow>
      {o.notes ? <BoxRow><Box label={t("ملاحظات", "Notes")} last><T>{o.notes}</T></Box></BoxRow> : null}
      {children ? <><TearLine hole={hole ?? c.bg} />{children}</> : null}
    </Paper>
  );
}
/** One continuous route line running through every status the parcel has reached. */
export function Timeline({ events }: { events: Pick<OrderEventDTO, "to" | "at">[] }) {
  const { c } = useTheme(), { pick, lang } = useI18n(), list = [...events].reverse();
  return (
    <View>
      {list.map((e, i) => (
        <View key={`${e.to}${e.at}`} style={{ flexDirection: "row", gap: 14 }}>
          <View style={{ width: 20, alignItems: "center" }}><View style={{ width: 4, height: 10, backgroundColor: i ? c.carbon : "transparent" }} /><View style={{ width: i ? 12 : 20, height: i ? 12 : 20, borderRadius: 10, borderWidth: 4, borderColor: c.carbon, backgroundColor: i ? c.carbon : c.bg }} /><View style={{ width: 4, flex: 1, backgroundColor: i < list.length - 1 ? c.carbon : "transparent" }} /></View>
          <View style={{ flex: 1, paddingBottom: 14, paddingTop: 5, flexDirection: "row", justifyContent: "space-between", gap: 10 }}><T weight={i ? "regular" : "bold"} style={{ flexShrink: 1 }}>{pick(STATUS_LABELS[e.to])}</T><Print size={18} tone="inkMuted">{when(e.at, lang)}</Print></View>
        </View>
      ))}
    </View>
  );
}
const st = StyleSheet.create({
  stub: { flexDirection: "row", overflow: "hidden", minHeight: 92 },
  tear: { width: 0, borderStartWidth: 2, borderStyle: "dashed" },
  hole: { position: "absolute", start: -9, width: 16, height: 16, borderRadius: 8 },
  end: { width: 104, alignItems: "center", justifyContent: "center", padding: 8, gap: 1 },
});
