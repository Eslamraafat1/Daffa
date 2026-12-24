import { Menu } from "@/features/menu";
import { useInbox, useMe, usePayoutMethod, useTickets } from "@/lib/data";
import { plural, useI18n } from "@/lib/i18n";
import { VEHICLE_LABELS } from "@/lib/labels";
import { useJobs } from "@/queue";
import { Screen } from "@/ui/screen";
import { T } from "@/ui/text";
export default function DriverMore() {
  const { t, pick, lang } = useI18n(), { data: me } = useMe(), inbox = useInbox(), payout = usePayoutMethod(), jobs = useJobs(), chats = useTickets().data?.filter((x) => x.status !== "closed").length ?? 0, v = me?.driver?.vehicle;
  return (
    <Screen tab title={me?.name ?? ""} head={v ? <T weight="mid">{pick(VEHICLE_LABELS[v])}</T> : undefined}>
      <Menu items={[
        { icon: "cash", label: t("النقد معك", "Cash in hand"), to: "/driver/cash" },
        { icon: "wallet", label: t("أين تُحوَّل مستحقاتك", "Where your payouts go"), sub: payout.data ? (payout.data.method ? t("محددة", "Set") : t("لم تحددها بعد", "Not set yet")) : undefined, to: "/payout" },
        { icon: "clock", label: t("سجل الشحنات", "Parcel history"), to: "/driver/history" },
        { icon: "scan", label: t("امسح طردًا", "Scan a parcel"), to: "/scan" },
        { icon: "cloud", label: t("خطوات لم تُرسل", "Steps not sent yet"), sub: jobs.length ? plural(jobs.length, lang, ["خطوة واحدة", "خطوتان", "خطوات", "خطوة"], ["step", "steps"]) : t("كل شيء وصل", "Everything has arrived"), to: "/sync" },
      ]} />
      <Menu items={[
        { icon: "bell", label: t("الإشعارات", "Notifications"), sub: inbox.data?.unread ? t(`${inbox.data.unread} جديدة`, `${inbox.data.unread} new`) : undefined, to: "/inbox" },
        { icon: "chat", label: t("محادثة الدعم", "Support chat"), sub: chats ? t(`${chats} مفتوحة`, `${chats} open`) : undefined, to: "/support" },
        { icon: "user", label: t("حسابي والإعدادات", "Account and settings"), to: "/profile" },
      ]} />
    </Screen>
  );
}
