import { useState } from "react";
import { Linking, Platform, View } from "react-native";
import { useI18n } from "@/lib/i18n";
import { Icon, type IconName } from "@/ui/icon";
import { Drawer, toast } from "@/ui/overlay";
import { Btn, Tap } from "@/ui/press";
import { T } from "@/ui/text";
import { useTheme } from "@/ui/theme";

/** Call, message and navigate: three thumb-sized targets that hand over to the apps drivers already use. */
export function Contact({ phone, at, text, name }: { phone: string; at: [number, number]; text: string; name: string }) {
  const { c } = useTheme(), { t } = useI18n(), [maps, setMaps] = useState(false), ll = `${at[1]},${at[0]}`;
  const open = (url: string) => { setMaps(false); void Linking.openURL(url).catch(() => toast(t("لا يوجد تطبيق يفتح هذا على هاتفك.", "No app on this phone can open that."), true)); };
  const items: [IconName, string, () => void][] = [["phone", t("اتصل", "Call"), () => open(`tel:${phone}`)], ["whatsapp", t("واتساب", "WhatsApp"), () => open(`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(text)}`)], ["navigate", t("الطريق", "Directions"), () => setMaps(true)]];
  return (
    <>
      <View style={{ flexDirection: "row", gap: 10 }}>{items.map(([icon, label, go]) => <Tap key={icon} onPress={go} accessibilityLabel={`${label} ${name}`} style={{ flex: 1, minHeight: 78, borderWidth: 1.5, borderColor: c.ink, borderRadius: 3, backgroundColor: c.surface, alignItems: "center", justifyContent: "center", gap: 4 }}><Icon name={icon} size={26} /><T weight="bold" size={14.5} center>{label}</T></Tap>)}</View>
      <Drawer open={maps} onClose={() => setMaps(false)} title={t("افتح الطريق في", "Open directions in")}>
        <Btn kind="line" label={t("خرائط جوجل", "Google Maps")} onPress={() => open(`https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=driving`)} /><Btn kind="line" label={t("ويز", "Waze")} onPress={() => open(`https://waze.com/ul?ll=${ll}&navigate=yes`)} />{Platform.OS === "ios" ? <Btn kind="line" label={t("خرائط أبل", "Apple Maps")} onPress={() => open(`https://maps.apple.com/?daddr=${ll}&dirflg=d`)} /> : null}
      </Drawer>
    </>
  );
}
