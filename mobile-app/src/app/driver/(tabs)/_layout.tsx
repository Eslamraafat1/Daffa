import { Redirect } from "expo-router";
import { Tabs } from "expo-router/js-tabs";
import { homeOf } from "@/features/session";
import { useMe, useRoute } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { TabBar } from "@/ui/tabbar";
export default function DriverTabs() {
  const { t } = useI18n(), { data: me } = useMe(), { route } = useRoute();
  if (me && homeOf(me) !== "/driver") return <Redirect href="/" />;
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(p) => <TabBar {...p} tabs={{ index: { icon: "home", label: t("الوردية", "Shift") }, route: { icon: "route", label: t("المسار", "Route"), dot: !!route?.stops.length }, earnings: { icon: "wallet", label: t("الأرباح", "Earnings") }, more: { icon: "menu", label: t("المزيد", "More") } }} />}>
      <Tabs.Screen name="index" /><Tabs.Screen name="route" /><Tabs.Screen name="earnings" /><Tabs.Screen name="more" />
    </Tabs>
  );
}
