import { useMutation, useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { ScrollView, useWindowDimensions, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { formatMoney } from "@/contract";
import { api } from "@/lib/api";
import { useHome, type DriverHome } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { iso, kg, km, useI18n } from "@/lib/i18n";
import { SERVICE_LABELS } from "@/lib/labels";
import { RouteDraw } from "@/map/route-draw";
import { toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { Ring } from "@/ui/ring";
import { goBack } from "@/ui/screen";
import { T } from "@/ui/text";
import { Box, BoxRow } from "@/features/waybill";
import { Field, Paper } from "@/ui/theme";

/** Thirty seconds, one glance: what it pays, how far, and whether there is cash to carry. */
export default function Offer() {
  const { t, lang, pick } = useI18n(), qc = useQueryClient(), at = useSafeAreaInsets(), { width } = useWindowDimensions(), live = useHome().data?.offer, [offer] = useState(live), [key] = useState(randomUUID);
  useEffect(() => { if (!offer) goBack(); else feel.ok(); }, [offer]);
  const close = () => { qc.setQueryData<DriverHome>(["home"], (h) => (h ? { ...h, offer: null } : h)); goBack(); };
  const answer = useMutation({
    mutationFn: (accept: boolean) => api<{ orderId: string }>("POST", `/driver/offers/${offer!.id}`, { body: { accept }, key: `${key}:${accept}` }),
    onSuccess: (r, accept) => { qc.setQueryData<DriverHome>(["home"], (h) => (h ? { ...h, offer: null } : h)); void qc.invalidateQueries({ queryKey: ["route"] }); void qc.invalidateQueries({ queryKey: ["home"] }); if (accept) { feel.ok(); router.replace(`/driver/stop/${r.orderId}`); } else goBack(); },
    onError: (e) => { toast(errorText(e), true); void qc.invalidateQueries({ queryKey: ["home"] }); close(); },
  });
  if (!offer) return null;
  const m = (v: number) => iso(formatMoney(v, offer.currency, lang)), pay = m(offer.payoutMinor);
  // The pay shares its line with the ring and must never be cut short, and the web build cannot shrink text to fit.
  const paySize = Math.min(50, Math.floor((width - 170) / (0.55 * (pay.length - 2))));
  return (
    <Field copy="yellow" style={{ flex: 1, paddingTop: at.top, paddingBottom: at.bottom + 14 }}>
      <StatusBar style="dark" />
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingTop: 14, gap: 14 }} showsVerticalScrollIndicator={false}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
          <View style={{ flex: 1 }}><T kind="head">{t("طلب جديد لك", "A new order for you")}</T><T weight="mid" tone="inkMuted" style={{ marginTop: 10 }}>{t("تربح", "You earn")}</T><T kind="hero" size={paySize} numberOfLines={1} adjustsFontSizeToFit>{pay}</T></View>
          <Ring endsAt={offer.expiresAt} windowS={offer.windowS} size={118} onEnd={() => { if (!answer.isPending) { toast(t("انتهى وقت العرض. القادم قريب.", "Time's up. The next one is close.")); close(); } }} />
        </View>
        <RouteDraw points={[offer.pickup, offer.dropoff]} height={190} label={t(`من ${offer.pickupLabel} إلى ${offer.cityAr}`, `From ${offer.pickupLabel} to ${offer.cityEn}`)} />
        <Paper>
          <BoxRow first><Box label={t("استلم من", "Collect from")}><T kind="head" size={17} numberOfLines={1}>{offer.pickupLabel}</T><T kind="small">{t(`على بعد ${iso(km(offer.toPickupM, lang))}`, `${km(offer.toPickupM, lang)} away`)}</T></Box><Box label={t("سلّم في", "Deliver in")} last><T kind="head" size={17} numberOfLines={1}>{pick({ ar: offer.cityAr, en: offer.cityEn })}</T><T kind="small">{t(`مشوار ${iso(km(offer.distanceM, lang))}`, `${km(offer.distanceM, lang)} trip`)}</T></Box></BoxRow>
          <BoxRow><Box label={t("تحصيل نقدي", "Cash to collect")} grow={1.3}><T weight="bold">{offer.codMinor ? m(offer.codMinor) : t("لا يوجد", "None")}</T></Box><Box label={t("الوزن", "Weight")}><T weight="bold">{iso(kg(offer.weightG, lang))}</T></Box><Box label={t("الخدمة", "Service")} last><T weight="bold" numberOfLines={1}>{pick(SERVICE_LABELS[offer.service])}</T></Box></BoxRow>
        </Paper>
      </ScrollView>
      <View style={{ paddingHorizontal: 20, paddingTop: 12, gap: 6 }}><Btn label={t("اقبل الطلب", "Accept the order")} busy={answer.isPending && answer.variables} disabled={answer.isPending} onPress={() => answer.mutate(true)} /><Btn kind="bare" label={t("ليس هذا الطلب", "Not this one")} disabled={answer.isPending} onPress={() => answer.mutate(false)} /></View>
    </Field>
  );
}
