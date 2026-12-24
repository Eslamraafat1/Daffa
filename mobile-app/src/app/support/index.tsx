import { router } from "expo-router";
import { View } from "react-native";
import { useTickets } from "@/lib/data";
import { useI18n, when } from "@/lib/i18n";
import { Icon } from "@/ui/icon";
import { Btn, Tap } from "@/ui/press";
import { Empty, Screen, State } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export default function Support() {
  const { t, lang } = useI18n(), { c } = useTheme(), q = useTickets();
  return (
    <Screen title={t("الدعم", "Support")} foot={<Btn icon="chat" label={t("ابدأ محادثة", "Start a conversation")} onPress={() => router.push("/support/new")} />} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending} head={<T weight="mid">{t("اكتب ما حدث، ويرد عليك شخص من فريق دفّة هنا.", "Tell us what happened. A person from Daffa answers here.")}</T>}>
      <State q={q} empty={q.data?.length === 0 ? <Empty title={t("لا محادثات", "No conversations")} body={t("إن كانت المشكلة في شحنة، أرفق رمزها لنصل إليها فورًا.", "If it's about a parcel, attach its code so we find it at once.")} /> : undefined}>
        <Paper>{q.data?.map((x, i) => <Tap key={x.id} onPress={() => router.push(`/support/${x.id}`)} style={{ padding: 14, gap: 2, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}><Icon name={x.status === "closed" ? "check" : "chat"} size={20} tone={x.status === "closed" ? "inkMuted" : "carbon"} /><T weight="bold" numberOfLines={1} style={{ flex: 1 }}>{x.subject}</T><T kind="label">{when(x.updatedAt, lang, "ago")}</T></View>{x.last ? <T kind="small" numberOfLines={2}>{x.last}</T> : null}<View style={{ flexDirection: "row", justifyContent: "space-between" }}><T kind="label" weight="bold" tone={x.status === "waiting" ? "carbon" : "inkMuted"}>{x.status === "closed" ? t("مغلقة", "Closed") : x.status === "waiting" ? t("ردّ الفريق، ننتظرك", "We replied, over to you") : t("ننظر فيها", "We're on it")}</T>{x.orderCode ? <Print size={17} tone="inkMuted">{x.orderCode}</Print> : null}</View></Tap>)}</Paper>
      </State>
    </Screen>
  );
}
