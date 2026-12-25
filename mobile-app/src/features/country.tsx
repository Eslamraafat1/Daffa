import { use, useState } from "react";
import { ScrollView, View } from "react-native";
import { useCountries, type Country } from "@/lib/data";
import { iso, useI18n } from "@/lib/i18n";
import { InRow } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { Drawer } from "@/ui/overlay";
import { Tap } from "@/ui/press";
import { T } from "@/ui/text";
import { useTheme } from "@/ui/theme";

export function Chooser({ label, value, items, onChange }: { label: string; value: string | null; items: readonly { id: string; name: string; side?: string }[]; onChange: (id: string) => void }) {
  const row = use(InRow), { c } = useTheme(), [open, setOpen] = useState(false), now = items.find((i) => i.id === value);
  return (
    <>
      <Tap onPress={() => setOpen(true)} accessibilityLabel={`${label}: ${now?.name ?? ""}`} style={{ ...(row ? { flexGrow: 1, flexBasis: 0 } : {}), minHeight: 66, borderEndWidth: 1, borderBottomWidth: 1, borderColor: c.line, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 6 }}>
        <T kind="label">{label}</T><View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 34 }}><T size={17} weight="mid" numberOfLines={1} style={{ flexShrink: 1 }}>{now?.name ?? "—"}</T><Icon name="down" size={17} /></View>
      </Tap>
      <Drawer open={open} onClose={() => setOpen(false)} title={label}>
        <ScrollView style={{ maxHeight: 420 }}>{items.map((i) => <Tap key={i.id} accessibilityState={{ selected: i.id === value }} onPress={() => { onChange(i.id); setOpen(false); }} style={{ minHeight: 54, flexDirection: "row", alignItems: "center", gap: 12, borderBottomWidth: 1, borderColor: c.line }}><T weight={i.id === value ? "bold" : "regular"} size={17} style={{ flex: 1 }}>{i.name}</T>{i.side ? <T tone="inkMuted">{i.side}</T> : null}{i.id === value ? <Icon name="check" tone="carbon" /> : null}</Tap>)}</ScrollView>
      </Drawer>
    </>
  );
}
export function CountryPick({ value, onChange }: { value: Country["code"]; onChange: (c: Country["code"]) => void }) {
  const { pick, t } = useI18n(), q = useCountries();
  return <Chooser label={t("الدولة", "Country")} value={value} onChange={(id) => onChange(id as Country["code"])} items={(q.data ?? []).map((c) => ({ id: c.code, name: pick({ ar: c.nameAr, en: c.nameEn }), side: iso(`+${c.dialCode}`) }))} />;
}
export function CityPick({ country, value, onChange }: { country: string; value: string | null; onChange: (id: string) => void }) {
  const { pick, t } = useI18n(), q = useCountries();
  return <Chooser label={t("المدينة", "City")} value={value} onChange={onChange} items={(q.data?.find((c) => c.code === country)?.cities ?? []).map((c) => ({ id: c.id, name: pick({ ar: c.nameAr, en: c.nameEn }) }))} />;
}
