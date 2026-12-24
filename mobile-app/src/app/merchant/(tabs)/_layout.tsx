import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { homeOf } from "@/features/session";
import { useMe, useOverview } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { TabBar } from "@/ui/tabbar";
export default function MerchantTabs() {
  const { t } = useI18n(), { data: me } = useMe(), { data: o } = useOverview();
  if (me && homeOf(me) !== "/merchant") return <Redirect href="/" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <TabBar {...p} tabs={{ index: { icon: "home", label: t("متجرك", "Store") }, orders: { icon: "parcel", label: t("الشحنات", "Parcels"), dot: !!o?.byStatus.delivery_failed }, wallet: { icon: "wallet", label: t("المحفظة", "Wallet") }, more: { icon: "menu", label: t("المزيد", "More") } }} />}>
      <Tabs.Screen name="index" /><Tabs.Screen name="orders" /><Tabs.Screen name="wallet" /><Tabs.Screen name="more" />
    </Tabs>
  );
}
