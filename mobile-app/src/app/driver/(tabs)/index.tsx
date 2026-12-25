import { router } from "expo-router";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { formatMoney } from "@/contract";
import { CashGauge } from "@/features/gauge";
import { useShift } from "@/features/shift";
import { StopLine } from "@/features/stops";
import { useHome, useInbox, useMe, useRoute } from "@/lib/data";
import { iso, parcels, useI18n, when } from "@/lib/i18n";
import { RouteDraw } from "@/map/route-draw";
import { Icon } from "@/ui/icon";
import { Btn, IconBtn, Tap } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { SlideOnline } from "@/ui/slide";
import { Amount } from "@/ui/amount";
import { Print, T } from "@/ui/text";
import { Paper } from "@/ui/theme";

export default function DriverHomeScreen() {
  const { t, lang } = useI18n(), { data: me } = useMe(), home = useHome(), { route } = useRoute(), inbox = useInbox(), shift = useShift(home.data), shown = useRef(""), h = home.data, offer = h?.offer, next = route?.stops[0];
  useEffect(() => { if (offer && shown.current !== offer.id && new Date(offer.expiresAt).getTime() > Date.now()) { shown.current = offer.id; router.push("/driver/offer"); } }, [offer]);
  return (
    <Screen tab onRefresh={() => void home.refetch()} refreshing={home.isRefetching && !home.isPending} head={
      <View style={{ gap: 14 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}><T kind="head" numberOfLines={1} style={{ flex: 1 }}>{me?.name}</T><IconBtn name="bell" label={t("الإشعارات", "Notifications")} badge={!!inbox.data?.unread} onPress={() => router.push("/inbox")} /></View>
        <View accessible><T weight="mid" tone="inkMuted">{t("ربحت في آخر 24 ساعة", "Earned in the last 24 hours")}</T><Amount size={46}>{h ? iso(formatMoney(h.last24h.earnedMinor, h.currency, lang)) : "—"}</Amount><T weight="mid">{!h ? "" : h.last24h.delivered ? t(`سلّمت ${parcels(h.last24h.delivered, lang, "object")}`, `${parcels(h.last24h.delivered, lang)} delivered`) : t("لم تسلّم شيئًا بعد", "Nothing delivered yet")}</T></View>
        {h ? <SlideOnline on={shift.online} busy={shift.busy} onChange={(on) => void shift.change(on)} /> : null}
      </View>}>
      {shift.sheets}
      <State q={home}>
        {shift.online && h?.shiftStartedAt ? <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }} accessibilityLiveRegion="polite"><Icon name="pin" tone="ok" size={20} weight={2.4} /><T size={14.5} weight="mid" tone="ok" style={{ flex: 1 }}>{t("نشارك موقعك الآن، حتى تنهي الوردية", "Sharing your location until you end the shift")}</T><Print size={19}>{when(h.shiftStartedAt, lang, "time")}</Print></View> : null}
        {next && route ? (
          <Section title={t("محطتك التالية", "Your next stop")} aside={<T kind="small" weight="mid">{t(`${route.stops.length} في المسار`, `${route.stops.length} on the route`)}</T>}>
            <Paper style={{ overflow: "hidden" }}><RouteDraw points={route.stops.map((s) => s.at)} height={150} label={t("شكل مسارك اليوم", "The shape of today's route")} /><StopLine stop={next} first /><View style={{ padding: 14, paddingTop: 4 }}><Btn label={t("افتح المحطة", "Open the stop")} onPress={() => router.push(`/driver/stop/${next.order.id}`)} /></View></Paper>
          </Section>
        ) : h ? <Empty title={shift.online ? t("ننتظر أول طلب", "Waiting for the first order") : t("لا محطات الآن", "No stops right now")} body={shift.online ? t("حين يقترب منك طلب يناسب مركبتك، يظهر العرض هنا كاملًا مع أجرك.", "When an order that fits your vehicle comes close, the offer opens here with your pay.") : t("ابدأ الوردية لتصلك العروض القريبة.", "Start your shift to get offers nearby.")} /> : null}
        {h ? <Section title={t("نقد معك", "Cash in hand")}><Tap onPress={() => router.push("/driver/cash")} accessibilityHint={t("يفتح تفاصيل النقد", "Opens the cash details")}><Paper style={{ padding: 16 }}><CashGauge cash={h.cash} /></Paper></Tap></Section> : null}
      </State>
    </Screen>
  );
}
