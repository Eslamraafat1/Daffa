import { router } from "expo-router";
import { View } from "react-native";
import { formatMoney } from "@/contract";
import { iso, useI18n } from "@/lib/i18n";
import type { Local, RouteStop } from "@/queue/outbox";
import { Icon } from "@/ui/icon";
import { Tap } from "@/ui/press";
import { Print, T } from "@/ui/text";
import { useTheme } from "@/ui/theme";

export const stopTitle = (s: RouteStop) => (s.kind === "pickup" || s.order.status === "returning" ? s.order.pickupLabel : s.order.recipientName);
/** A stop on the continuous route line. Pink square: collect from the merchant. Carbon: hand to the recipient. */
export function StopLine({ stop, n = 1, first, last, link }: { stop: Local<RouteStop>; n?: number; first?: boolean; last?: boolean; link?: boolean }) {
  const { c } = useTheme(), { t, lang, pick } = useI18n(), o = stop.order, back = o.status === "returning", take = stop.kind === "pickup", what = back ? t("أعِد للتاجر", "Return to merchant") : take ? t("استلم", "Collect") : t("سلّم", "Deliver");
  const row = { flexDirection: "row", gap: 14, paddingHorizontal: 14, minHeight: 84 } as const, name = `${n}. ${what} ${stopTitle(stop)}`, body = (
    <>
      <View style={{ width: 34, alignItems: "center" }}>
        <View style={{ width: 5, height: 14, backgroundColor: first ? "transparent" : c.carbon }} />
        <View style={{ width: 34, height: 34, borderRadius: 3, backgroundColor: take || back ? c.pink : c.carbon, alignItems: "center", justifyContent: "center" }}><Print size={22} style={{ color: take || back ? c.onCopy : c.onCarbon }}>{n}</Print></View>
        <View style={{ width: 5, flex: 1, backgroundColor: last ? "transparent" : c.carbon }} />
      </View>
      <View style={{ flex: 1, paddingTop: 12, paddingBottom: 12, minWidth: 0 }}>
        <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}><T kind="label" weight="bold" tone={back ? "warn" : "carbon"}>{what}</T>{stop.unsynced ? <Icon name="cloud" size={15} tone="warn" /> : null}</View>
        <T kind="head" size={17} numberOfLines={1}>{stopTitle(stop)}</T><T kind="small" numberOfLines={2}>{take || back ? o.pickupLine : `${pick({ ar: o.cityAr, en: o.cityEn })}${lang === "ar" ? "، " : ", "}${o.addressLine}`}</T>
      </View>
      {!take && !back && o.codMinor > 0 ? <View style={{ justifyContent: "center", alignItems: "flex-end" }}><T kind="label">{t("حصّل", "Collect")}</T><T weight="bold">{iso(formatMoney(o.codMinor, o.currency, lang))}</T></View> : null}
      {link ? <View style={{ justifyContent: "center" }}><Icon name="chevron" size={16} tone="inkMuted" /></View> : null}
    </>
  );
  return link ? <Tap onPress={() => router.push(`/driver/stop/${o.id}`)} style={row} accessibilityLabel={name}>{body}</Tap> : <View style={row} accessible accessibilityLabel={name}>{body}</View>;
}
