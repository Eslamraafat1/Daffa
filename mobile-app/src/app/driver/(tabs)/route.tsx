import { router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { FAIL_REASONS } from "@/contract";
import { StopLine, stopTitle } from "@/features/stops";
import { OrderStub } from "@/features/waybill";
import { useRoute } from "@/lib/data";
import { iso, km, useI18n } from "@/lib/i18n";
import { distance } from "@/map/line";
import { RouteMap } from "@/map/map";
import { hasPermission, here } from "@/location/gps";
import { Btn } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { T } from "@/ui/text";
import { Paper } from "@/ui/theme";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";

export default function RouteScreen() {
  const { t, lang, pick } = useI18n(), q = useRoute(), stops = q.route?.stops ?? [], attention = q.route?.attention ?? [], [me, setMe] = useState<[number, number] | null>(null);
  useFocusEffect(useCallback(() => { let on = true; void hasPermission().then((ok) => (ok ? here() : null)).then((p) => { if (on && p) setMe([p.lng, p.lat]); }).catch(() => undefined); return () => { on = false; }; }, []));
  const line = [...(me ? [me] : []), ...stops.map((s) => s.at)], len = distance(line);
  return (
    <Screen tab pad={false} title={t("مسار اليوم", "Today's route")} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending} head={<T weight="mid">{stops.length ? t(`${stops.length} محطات، نحو ${iso(km(len, lang))} بأقصر ترتيب`, `${stops.length} stops, about ${km(len, lang)} in the shortest order`) : t("نرتّب محطاتك هنا تلقائيًا", "Your stops are put in order here")}</T>}>
      <State q={q} empty={!stops.length && !attention.length ? <View style={{ padding: 20 }}><Empty title={t("المسار فارغ", "The route is empty")} body={t("كل طلب تقبله يأخذ مكانه في أقصر مسار.", "Every order you accept takes its place on the shortest route.")} action={<Btn kind="line" label={t("ارجع للوردية", "Back to the shift")} onPress={() => router.navigate("/driver")} />} /></View> : undefined}>
        {stops.length ? <View style={{ height: 300, marginTop: 10 }}><RouteMap height={300} route={line} pins={[...stops.map((s, i) => ({ id: s.id, at: s.at, kind: s.kind === "pickup" || s.order.status === "returning" ? ("pickup" as const) : ("dropoff" as const), label: String(i + 1), name: `${i + 1}. ${stopTitle(s)}` })), ...(me ? [{ id: "me", at: me, kind: "driver" as const, name: t("موقعك", "You") }] : [])]} onPin={(id) => { const s = stops.find((x) => x.id === id); if (s) router.push(`/driver/stop/${s.order.id}`); }} /></View> : null}
        <View style={{ padding: 20, gap: 20 }}>
          {stops.length ? <Paper>{stops.map((s, i) => <StopLine key={s.id} stop={s} n={i + 1} first={i === 0} last={i === stops.length - 1} link />)}</Paper> : null}
          <View style={{ flexDirection: "row", gap: 10 }}><Btn kind="line" icon="scan" label={t("امسح طردًا", "Scan a parcel")} onPress={() => router.push("/scan")} style={{ flex: 1 }} /></View>
          {attention.length ? <Section title={t("بانتظار قرار التاجر", "Waiting for the merchant")}>{attention.map((o) => <View key={o.id} style={{ gap: 4 }}><OrderStub o={o} href={`/driver/stop/${o.id}`} />{o.failReason ? <T kind="small">{pick(FAIL_REASONS[o.failReason])}</T> : null}</View>)}</Section> : null}
        </View>
      </State>
    </Screen>
  );
}
