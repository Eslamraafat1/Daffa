import { router } from "expo-router";
import { View } from "react-native";
import { useAddresses } from "@/lib/data";
import { useI18n } from "@/lib/i18n";
import { Icon } from "@/ui/icon";
import { Btn, Tap } from "@/ui/press";
import { Empty, Screen, State } from "@/ui/screen";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";
export default function Addresses() {
  const { t } = useI18n(), { c } = useTheme(), q = useAddresses(), add = <Btn icon="plus" label={t("أضف عنوانًا", "Add an address")} onPress={() => router.push("/merchant/address/new")} />;
  return (
    <Screen title={t("عناوين الاستلام", "Pickup addresses")} foot={add} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending}>
      <State q={q} empty={q.data?.length === 0 ? <Empty title={t("لا عناوين بعد", "No addresses yet")} body={t("المكان الذي يستلم منه السائق طرودك.", "The place where drivers collect your parcels.")} /> : undefined}>
        <Paper>{q.data?.map((a, i) => <Tap key={a.id} onPress={() => router.push(`/merchant/address/${a.id}`)} accessibilityLabel={`${a.label}. ${a.line}`} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16, borderTopWidth: i ? 1 : 0, borderColor: c.line }}><Icon name="store" size={26} /><View style={{ flex: 1, gap: 1 }}><T weight="bold" size={17}>{a.label}</T><T kind="small">{a.line}</T><Print size={18} tone="inkMuted">{a.phone}</Print>{a.isDefault ? <T kind="label" tone="carbon" weight="bold">{t("الأساسي", "Default")}</T> : null}</View><Icon name="chevron" size={18} tone="inkMuted" /></Tap>)}</Paper>
      </State>
    </Screen>
  );
}
