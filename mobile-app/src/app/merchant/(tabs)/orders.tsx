import { router, useLocalSearchParams } from "expo-router";
import { useDeferredValue, useState } from "react";
import { ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ORDER_STATUSES, STATUS_LABELS, type OrderStatus } from "@/contract";
import { OrderFeed } from "@/features/feed";
import { useI18n } from "@/lib/i18n";
import { Icon } from "@/ui/icon";
import { Btn, IconBtn, Tap } from "@/ui/press";
import { FONT, T } from "@/ui/text";
import { Field, Paper, useTheme } from "@/ui/theme";

type Filter = OrderStatus | "open" | "all";
const FILTERS: Filter[] = ["open", "all", "confirmed", "out_for_delivery", "delivered", "delivery_failed", "returned", "cancelled"];
const known = (f?: string): Filter => (f && (f === "all" || ORDER_STATUSES.includes(f as OrderStatus)) ? (f as Filter) : "open");
export default function Orders() {
  const { f } = useLocalSearchParams<{ f?: string }>(), { t, pick, rtl } = useI18n(), { c } = useTheme(), at = useSafeAreaInsets(), [mine, setMine] = useState<{ from?: string; v: Filter } | null>(null), [q, setQ] = useState(""), text = useDeferredValue(q.trim());
  const now = mine && mine.from === f ? mine.v : known(f), name = (x: Filter) => (x === "open" ? t("المفتوحة", "Open") : x === "all" ? t("الكل", "All") : pick(STATUS_LABELS[x]));
  return (
    <OrderFeed status={text ? undefined : now === "all" ? undefined : now} q={text || undefined} href={(o) => `/order/${o.id}`}
      empty={text ? { title: t("لا نتيجة", "No match"), body: t("ابحث برمز الشحنة أو اسم المستلم أو هاتفه.", "Search by parcel code, recipient name or phone.") } : { title: t("لا شحنات هنا", "No parcels here"), body: t("حين تتغير حالة شحنة تنتقل إلى قسمها تلقائيًا.", "Parcels move here by themselves when their status changes."), action: <Btn small label={t("اكتب بوليصة", "Write a waybill")} onPress={() => router.push("/merchant/new")} /> }}
      head={
        <Field style={{ paddingTop: at.top + 10, gap: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 20 }}><T kind="title" accessibilityRole="header" style={{ flex: 1 }}>{t("الشحنات", "Parcels")}</T><IconBtn name="scan" label={t("امسح بوليصة", "Scan a waybill")} onPress={() => router.push("/scan")} /><IconBtn name="plus" label={t("بوليصة جديدة", "New waybill")} onPress={() => router.push("/merchant/new")} /></View>
          <View style={{ paddingHorizontal: 20 }}><Paper style={{ flexDirection: "row", alignItems: "center", paddingHorizontal: 12, gap: 8 }}><Search value={q} onChange={setQ} rtl={rtl} label={t("ابحث بالاسم أو الهاتف أو الرمز", "Search name, phone or code")} /></Paper></View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 4 }} accessibilityRole="tablist">
            {FILTERS.map((x) => { const on = !text && x === now; return <Tap key={x} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => { setQ(""); setMine({ from: f, v: x }); }} style={{ minHeight: 46, paddingHorizontal: 14, justifyContent: "center", borderTopStartRadius: 3, borderTopEndRadius: 3, backgroundColor: on ? "#11153A" : "transparent" }}><T size={14.5} weight={on ? "bold" : "mid"} style={{ color: on ? c.pink : "#11153A" }}>{name(x)}</T></Tap>; })}
          </ScrollView>
        </Field>} />
  );
}
function Search({ value, onChange, label, rtl }: { value: string; onChange: (v: string) => void; label: string; rtl: boolean }) {
  const { c } = useTheme(), { t } = useI18n();
  return <><Icon name="search" size={20} tone="inkMuted" /><TextInput value={value} onChangeText={onChange} placeholder={label} accessibilityLabel={label} placeholderTextColor={c.inkMuted} returnKeyType="search" autoCorrect={false} maxFontSizeMultiplier={1.5} style={[{ flex: 1, minHeight: 50, minWidth: 0, color: c.ink, fontSize: 16, fontFamily: rtl ? FONT.arMid : FONT.enMid, textAlign: rtl ? "right" : "left" }, { outlineStyle: "none" } as object]} />{value ? <IconBtn name="close" label={t("امسح البحث", "Clear search")} onPress={() => onChange("")} /> : null}</>;
}
