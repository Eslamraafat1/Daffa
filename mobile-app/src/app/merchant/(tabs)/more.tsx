import { Menu } from "@/features/menu";
import { useAddresses, useInbox, useMe, useOverview, usePayoutMethod, useTickets } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function MerchantMore() {
  const { t } = useI18n(), { data: me } = useMe(), inbox = useInbox(), payout = usePayoutMethod(), o = useOverview().data, addr = useAddresses().data, chats = useTickets().data?.filter((x) => x.status !== "closed").length ?? 0;
  return (
    <Screen tab title={me?.merchant?.name ?? ""} head={<T weight="mid">{me?.name}</T>}>
      <Menu items={[
        { icon: "returns", label: t("المرتجعات", "Returns"), sub: o?.byStatus.delivery_failed ? t(`${o.byStatus.delivery_failed} تنتظر قرارك`, `${o.byStatus.delivery_failed} waiting for your decision`) : t("ما تعذّر تسليمه وما عاد إليك", "What wasn't delivered and what came back"), to: "/merchant/returns" },
        { icon: "store", label: t("عناوين الاستلام", "Pickup addresses"), sub: addr ? t(`${addr.length} محفوظة`, `${addr.length} saved`) : undefined, to: "/merchant/addresses" },
        { icon: "wallet", label: t("أين تُحوَّل مستحقاتك", "Where your payouts go"), sub: payout.data ? (payout.data.method ? t("محددة", "Set") : t("لم تحددها بعد", "Not set yet")) : undefined, to: "/payout" },
        { icon: "scan", label: t("امسح بوليصة", "Scan a waybill"), to: "/scan" },
        { icon: "search", label: t("تتبّع أي شحنة", "Track any parcel"), to: "/track" },
      ]} />
      <Menu items={[
        { icon: "bell", label: t("الإشعارات", "Notifications"), sub: inbox.data?.unread ? t(`${inbox.data.unread} جديدة`, `${inbox.data.unread} new`) : undefined, to: "/inbox" },
        { icon: "chat", label: t("محادثة الدعم", "Support chat"), sub: chats ? t(`${chats} مفتوحة`, `${chats} open`) : undefined, to: "/support" },
        { icon: "user", label: t("حسابي والإعدادات", "Account and settings"), to: "/profile" },
      ]} />
    </Screen>
  );
}
