import { Redirect, router } from "expo-router";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { homeOf } from "@/features/session";
import { api } from "@/lib/api";
import { useInbox, useMe, type Notice } from "@/lib/data";
import { useI18n, when } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { Icon, type IconName } from "@/ui/icon";
import { Tap } from "@/ui/press";
import { Empty, Screen, State } from "@/ui/screen";
import { T } from "@/ui/text";
import { Lead, Paper, useTheme } from "@/ui/theme";
const ICON: Record<string, IconName> = { order: "parcel", offer: "route", payout: "cash", payout_method: "shield", ticket: "chat", document: "doc", driver: "car" };
export default function Inbox() {
  const { data: me } = useMe(); if (me === null) return <Redirect href="/" />;
  return <Lead copy={me?.role === "driver" ? "yellow" : "pink"}><List driver={me?.role === "driver"} home={me ? homeOf(me) : "/setup"} /></Lead>;
}
function List({ driver, home }: { driver: boolean; home: ReturnType<typeof homeOf> }) {
  const { t, pick, lang } = useI18n(), { c } = useTheme(), q = useInbox(), sent = useRef(false), unread = q.data?.unread ?? 0;
  /* Opening the inbox is reading it. The marks stay on screen until the next visit. */
  useEffect(() => { if (unread && !sent.current) { sent.current = true; void api("POST", "/notifications/read").catch(() => undefined); } }, [unread]);
  useEffect(() => () => { if (sent.current) void queryClient.invalidateQueries({ queryKey: ["inbox"] }); }, []);
  const open = (n: Notice) => { if (n.kind === "ticket") router.push("/support"); else if (n.kind === "offer") router.push("/driver"); else if (n.orderId) router.push(driver ? `/driver/stop/${n.orderId}` : `/order/${n.orderId}`); else if (n.kind === "payout_method") router.push("/payout"); else if (n.kind === "payout") router.push(driver ? "/driver/earnings" : "/merchant/wallet"); else router.push(home); };
  return (
    <Screen title={t("الإشعارات", "Notifications")} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending}>
      <State q={q} empty={q.data?.items.length === 0 ? <Empty title={t("لا جديد", "Nothing new")} body={driver ? t("العروض والتحويلات وأخبار حسابك تظهر هنا.", "Offers, payouts and account news appear here.") : t("كل تغيّر في شحناتك وتحويلاتك يظهر هنا.", "Every change to your parcels and payouts appears here.")} /> : undefined}>
        <Paper>{q.data?.items.map((n, i) => <Tap key={n.id} onPress={() => open(n)} accessibilityLabel={`${pick({ ar: n.titleAr, en: n.titleEn })}. ${pick({ ar: n.bodyAr, en: n.bodyEn })}`} style={{ flexDirection: "row", gap: 12, padding: 14, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><Icon name={ICON[n.kind] ?? "bell"} size={22} tone={n.readAt ? "inkMuted" : "carbon"} weight={n.readAt ? 1.9 : 2.6} /><View style={{ flex: 1 }}><View style={{ flexDirection: "row", justifyContent: "space-between", gap: 8 }}><T weight={n.readAt ? "mid" : "bold"} style={{ flex: 1 }}>{pick({ ar: n.titleAr, en: n.titleEn })}</T><T kind="label">{when(n.createdAt, lang, "ago")}</T></View><T kind="small">{pick({ ar: n.bodyAr, en: n.bodyEn })}</T></View></Tap>)}</Paper>
      </State>
    </Screen>
  );
}
