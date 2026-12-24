import { router, useLocalSearchParams } from "expo-router";
import { useEffect } from "react";
import { Share, View } from "react-native";
import { FINAL_STATUSES, type OrderStatus } from "@/contract";
import { Status, Timeline } from "@/features/waybill";
import { codeFrom } from "@/lib/code";
import { trackUrl } from "@/lib/config";
import { useMe, useTracking } from "@/lib/data";
import { ApiFail } from "@/lib/fail";
import { useI18n, when } from "@/lib/i18n";
import { useLive } from "@/lib/live";
import { sawCode } from "@/lib/seen";
import { RouteMap } from "@/map/map";
import { Barcode } from "@/ui/barcode";
import { Btn, IconBtn } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { Stamp } from "@/ui/stamp";
import { Print, T } from "@/ui/text";
import { Paper } from "@/ui/theme";

/** What a recipient sees. No account, no name, no exact address: only where the parcel stands. */
export default function Track() {
  const { code: raw } = useLocalSearchParams<{ code: string }>(), code = codeFrom(raw) ?? raw, { t, lang, pick } = useI18n(), { data: me } = useMe(), q = useTracking(code), p = q.data, over = !!p && FINAL_STATUSES.includes(p.status), missing = q.error instanceof ApiFail && q.error.status === 404;
  useLive(me === null && !!p && !over, code);
  useEffect(() => { if (p) sawCode(p.code); }, [p]);
  const now: Partial<Record<OrderStatus, string>> = {
    confirmed: t("سجّلنا الشحنة، ونختار لها سائقًا.", "We have the parcel and are choosing a driver."), offering: t("سجّلنا الشحنة، ونختار لها سائقًا.", "We have the parcel and are choosing a driver."), assigned: t("السائق في طريقه لاستلامها من المتجر.", "The driver is on the way to collect it from the shop."), picked_up: t("الطرد مع السائق.", "The driver has your parcel."), in_transit: t("الطرد يتحرك نحو مدينتك.", "Your parcel is moving towards your city."),
    out_for_delivery: p?.hasCod ? t("السائق في الطريق إليك. جهّز المبلغ ورمز التسليم.", "The driver is on the way. Have the cash and your delivery code ready.") : t("السائق في الطريق إليك. جهّز رمز التسليم.", "The driver is on the way. Have your delivery code ready."),
    delivery_failed: t("لم نتمكن من التسليم. تواصل مع المتجر ليحدد موعدًا آخر.", "We couldn't deliver. Contact the shop to agree on another time."), rescheduled: t("سنعيد المحاولة. أبقِ هاتفك قريبًا.", "We'll try again. Keep your phone close."), returning: t("الطرد عائد إلى المتجر.", "The parcel is going back to the shop."), returned: t("عاد الطرد إلى المتجر.", "The parcel went back to the shop."), cancelled: t("ألغى المتجر هذه الشحنة.", "The shop cancelled this parcel."),
  };
  return (
    <Screen copy="carbon" pad={false} title={t("شحنتك", "Your parcel")} right={p ? <IconBtn name="share" label={t("شارك التتبع", "Share tracking")} onPress={() => void Share.share({ message: trackUrl(p.code, lang) })} /> : undefined} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending}
      head={p ? <View style={{ gap: 4 }}><Status status={p.status} size={24} />{now[p.status] ? <T size={17}>{now[p.status]!}</T> : null}</View> : undefined}>
      {missing ? <View style={{ padding: 20 }}><Empty title={t("لم نجد هذا الرمز", "We couldn't find this code")} body={t("راجع الرمز في رسالة المتجر: يبدأ بحرفين ويتكون من 12 خانة.", "Check the code in the shop's message: it starts with two letters and has 12 characters.")} action={<Btn small kind="line" label={t("اكتب رمزًا آخر", "Enter another code")} onPress={() => router.replace("/track")} />} /></View> :
        <State q={q}>{p ? <>
          {p.status === "delivered" ? <View style={{ paddingVertical: 40 }}><Stamp text={t("تم التسليم", "Delivered")} size={44} delay={240} /></View> : null}
          {!over ? <View style={{ marginTop: 10 }}><RouteMap height={320} route={p.driver ? [[p.driver.lng, p.driver.lat], [p.area.lng, p.area.lat]] : undefined} pins={[{ id: "area", at: [p.area.lng, p.area.lat], kind: "area", name: t("المنطقة التقريبية للتسليم", "Approximate delivery area") }, ...(p.driver ? [{ id: "driver", at: [p.driver.lng, p.driver.lat] as [number, number], kind: "driver" as const, name: t("السائق", "The driver") }] : [])]} /></View> : null}
          <View style={{ padding: 20, gap: 20 }}>
            <Paper style={{ padding: 16, gap: 8 }}><Barcode code={p.code} height={46} /><View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><Print size={24}>{p.code}</Print><T weight="mid">{pick({ ar: p.cityAr, en: p.cityEn })}</T></View><T kind="small">{t(`آخر تحديث ${when(p.updatedAt, lang)}`, `Last update ${when(p.updatedAt, lang)}`)}</T></Paper>
            <Section title={t("رحلة الطرد", "The parcel's journey")}><Timeline events={p.events} /></Section>
            {!over ? <T kind="small">{t("نعرض المنطقة لا العنوان، حمايةً لخصوصيتك. يظهر السائق على الخريطة حين يخرج للتسليم.", "We show the area, not the address, to protect your privacy. The driver appears on the map once out for delivery.")}</T> : null}
          </View>
        </> : null}</State>}
    </Screen>
  );
}
