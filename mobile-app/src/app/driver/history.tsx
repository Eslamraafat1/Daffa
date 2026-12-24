import { useState } from "react";
import { OrderFeed } from "@/features/feed";
import { useI18n } from "@/lib/i18n";
import { Edges } from "@/ui/form";
import { TopBar } from "@/ui/screen";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Field } from "@/ui/theme";
export default function History() {
  const { t } = useI18n(), at = useSafeAreaInsets(), [s, setS] = useState<"delivered" | "returned">("delivered");
  return <OrderFeed status={s} href={(o) => `/driver/stop/${o.id}`} empty={{ title: t("لا شيء بعد", "Nothing yet"), body: t("كل شحنة تنهيها تُحفظ هنا مع أجرك عنها.", "Every parcel you finish is kept here with your pay for it.") }} head={<Field style={{ paddingTop: at.top }}><View style={{ paddingHorizontal: 6 }}><TopBar title={t("سجل الشحنات", "Parcel history")} /></View><View style={{ paddingHorizontal: 20, paddingTop: 6 }}><Edges value={s} onChange={setS} options={[{ value: "delivered", label: t("سُلّمت", "Delivered") }, { value: "returned", label: t("أُعيدت", "Returned") }]} /></View></Field>} />;
}
