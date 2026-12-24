import { router } from "expo-router";
import { View } from "react-native";
import { FAIL_REASONS } from "@/contract";
import { OrderStub } from "@/features/waybill";
import { useOrders } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { Btn } from "@/ui/press";
import { Empty, Screen, Section, State } from "@/ui/screen";
import { T } from "@/ui/text";
export default function Returns() {
  const { t, pick } = useI18n(), wait = useOrders({ status: "delivery_failed" }), back = useOrders({ status: "returning" }), home = useOrders({ status: "returned" }), all = [wait, back, home];
  const rows = (q: typeof wait) => q.data?.pages.flatMap((p) => p.items) ?? [], none = all.every((q) => q.data && !rows(q).length);
  const group = (q: typeof wait, title: string, why?: boolean) => rows(q).length ? <Section title={title}>{rows(q).map((o) => <View key={o.id} style={{ gap: 6 }}><OrderStub o={o} href={`/order/${o.id}`} showStatus={!why} />{why && o.failReason ? <T weight="mid" tone="bad" size={14.5}>{pick(FAIL_REASONS[o.failReason])}</T> : null}</View>)}{q.hasNextPage ? <Btn kind="line" small label={t("المزيد", "More")} busy={q.isFetchingNextPage} onPress={() => void q.fetchNextPage()} /> : null}</Section> : null;
  const first = all.find((q) => q.data === undefined) ?? wait;
  return (
    <Screen title={t("المرتجعات", "Returns")} onRefresh={() => all.forEach((q) => void q.refetch())} refreshing={wait.isRefetching && !wait.isPending} head={<T weight="mid">{t("ما لم يصل: تعيد المحاولة أو ترجعه إليك.", "What didn't arrive: try again or bring it back.")}</T>}>
      <State q={first} empty={none ? <Empty title={t("كل شيء وصل", "Everything arrived")} body={t("إن تعذّر تسليم شحنة يصلك إشعار، وتختار من هنا ما يحدث لها.", "If a delivery fails you'll be notified, and you decide here what happens next.")} action={<Btn small kind="line" label={t("الشحنات المفتوحة", "Open parcels")} onPress={() => router.navigate("/merchant/orders")} />} /> : undefined}>
        {group(wait, t("تنتظر قرارك", "Waiting for you"), true)}{group(back, t("في الطريق إليك", "On the way back"))}{group(home, t("عادت إليك", "Returned to you"))}
      </State>
    </Screen>
  );
}
