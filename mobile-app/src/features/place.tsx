import { useState } from "react";
import { Modal, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useI18n } from "@/lib/i18n";
import { askPermission, here } from "@/location/gps";
import { RouteMap } from "@/map/map";
import { Icon } from "@/ui/icon";
import { toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { TopBar } from "@/ui/screen";
import { T } from "@/ui/text";
import { copyColor, Field, Paper, useTheme } from "@/ui/theme";

/** Move the map under the pin until it stands on the door. */
export function PlacePick({ open, onClose, start, onPick, title }: { open: boolean; onClose: () => void; start: [number, number]; onPick: (at: [number, number]) => void; title: string }) {
  return <Modal visible={open} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>{open ? <Body {...{ onClose, start, onPick, title }} /> : null}</Modal>;
}
function Body({ onClose, start, onPick, title }: { onClose: () => void; start: [number, number]; onPick: (at: [number, number]) => void; title: string }) {
  const { t } = useI18n(), at = useSafeAreaInsets(), theme = useTheme(), [centre, setCentre] = useState(start), [origin, setOrigin] = useState(start), [busy, setBusy] = useState(false);
  async function mine() { setBusy(true); try { if ((await askPermission()) !== "granted") { toast(t("اسمح بالموقع من إعدادات الهاتف، أو حرّك الخريطة بيدك.", "Allow location in the phone's settings, or move the map by hand."), true); return; } const p = await here(); if (p) setOrigin([p.lng, p.lat]); } finally { setBusy(false); } }
  return (
    <View style={{ flex: 1, backgroundColor: theme.c.bg }}>
      <Field style={{ paddingTop: at.top, paddingHorizontal: 6 }}><TopBar title={title} close onBack={onClose} /></Field>
      <View style={{ flex: 1 }}>
        <RouteMap key={origin.join()} pins={[]} centre={origin} onCentre={setCentre} />
        <View pointerEvents="none" style={{ position: "absolute", top: "50%", start: 0, end: 0, alignItems: "center", marginTop: -52 }}>
          <View style={{ width: 46, height: 40, borderRadius: 3, backgroundColor: copyColor(theme, theme.lead), borderWidth: 2.5, borderColor: "#11153A", alignItems: "center", justifyContent: "center" }}><Icon name="home" size={22} color="#11153A" weight={2.4} /></View><View style={{ width: 4, height: 12, backgroundColor: "#11153A" }} />
        </View>
      </View>
      <Paper style={{ borderRadius: 0, padding: 20, paddingBottom: at.bottom + 16, gap: 10 }}>
        <T weight="mid">{t("حرّك الخريطة حتى يقف الدبوس على الباب.", "Move the map until the pin stands on the door.")}</T>
        <Btn label={t("هذا هو المكان", "This is the place")} onPress={() => { onPick(centre); onClose(); }} />
        <Btn kind="line" icon="locate" label={t("موقعي الآن", "Where I am now")} busy={busy} onPress={() => void mine()} />
      </Paper>
    </View>
  );
}
