import { useMutation } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { normalizePhone } from "@/contract";
import { CityPick } from "@/features/country";
import { PlacePick } from "@/features/place";
import { api } from "@/lib/api";
import { useAddresses, useCountries, useMe, type Address } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { RouteMap } from "@/map/map";
import { Cell, Form, Tick } from "@/ui/form";
import { Confirm } from "@/ui/overlay";
import { Btn, Tap } from "@/ui/press";
import { goBack, Screen, State } from "@/ui/screen";
import { T } from "@/ui/text";
export default function AddressPage() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t } = useI18n(), q = useAddresses(), a = q.data?.find((x) => x.id === id);
  if (id !== "new" && !a) return <Screen title={t("عنوان الاستلام", "Pickup address")}><State q={q}><T>{t("لم نجد هذا العنوان.", "We couldn't find this address.")}</T></State></Screen>;
  return <Edit key={id} a={a} first={!q.data?.length} />;
}
function Edit({ a, first }: { a?: Address; first: boolean }) {
  const { t } = useI18n(), { data: me } = useMe(), country = me?.merchant?.country ?? "EG", cities = useCountries().data?.find((c) => c.code === country)?.cities ?? [];
  const [f, setF] = useState({ label: a?.label ?? (first ? (me?.merchant?.name ?? "") : ""), contactName: a?.contactName ?? me?.name ?? "", phone: a?.phone ?? me?.phone ?? "", cityId: a?.cityId ?? null, line: a?.line ?? "", at: a ? ([a.lng, a.lat] as [number, number]) : null, isDefault: a?.isDefault ?? first }), set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const [bad, setBad] = useState<Record<string, string>>({}), [map, setMap] = useState(false), [del, setDel] = useState(false), cityId = f.cityId ?? cities[0]?.id ?? null, city = cities.find((c) => c.id === cityId), point: [number, number] = f.at ?? (city ? [city.lng, city.lat] : [31.2357, 30.0444]);
  const after = () => { feel.ok(); void queryClient.invalidateQueries({ queryKey: ["addresses"] }); goBack(); };
  const save = useMutation({ mutationFn: () => api(a ? "PUT" : "POST", a ? `/addresses/${a.id}` : "/addresses", { body: { label: f.label.trim(), contactName: f.contactName.trim(), phone: f.phone, cityId, line: f.line.trim(), lng: point[0], lat: point[1], isDefault: f.isDefault } }), onSuccess: after }), remove = useMutation({ mutationFn: () => api("DELETE", `/addresses/${a!.id}`), onSuccess: after });
  const submit = () => { const e: Record<string, string> = {}; if (f.label.trim().length < 2) e.label = t("سمِّ المكان، مثل: المعرض.", "Name the place, such as Showroom."); if (f.contactName.trim().length < 2) e.contactName = t("من يسلّم السائق؟", "Who hands over?"); if (!normalizePhone(f.phone, country)) e.phone = t("رقم غير صحيح لهذه الدولة.", "Not a valid number for this country."); if (f.line.trim().length < 4) e.line = t("اكتب الشارع ورقم المبنى.", "Enter the street and building."); if (!f.at) e.at = t("حدد الباب على الخريطة ليصل السائق إليه.", "Set the door on the map so the driver finds it."); setBad(e); if (Object.keys(e).length) feel.no(); else save.mutate(); };
  return (
    <Screen title={a ? a.label : t("عنوان جديد", "New address")} foot={<>{save.error || remove.error ? <T tone="bad" weight="mid">{errorText(save.error ?? remove.error)}</T> : null}<Btn label={t("احفظ العنوان", "Save the address")} busy={save.isPending} onPress={submit} /></>}>
      <Tap onPress={() => setMap(true)} accessibilityLabel={t("حدد الباب على الخريطة", "Set the door on the map")}><View pointerEvents="none" style={{ borderRadius: 3, overflow: "hidden" }}><RouteMap key={point.join()} height={170} centre={point} pins={f.at ? [{ id: "door", at: f.at, kind: "pickup", name: f.label }] : []} /></View><T weight="bold" tone={bad.at ? "bad" : "carbon"} style={{ marginTop: 8 }}>{bad.at ?? (f.at ? t("عدّل مكان الباب", "Move the door") : t("حدد الباب على الخريطة", "Set the door on the map"))}</T></Tap>
      <Form>
        <Cell label={t("اسم المكان", "Place name")} value={f.label} onChangeText={(label) => set({ label })} error={bad.label} /><CityPick country={country} value={cityId} onChange={(id) => set({ cityId: id, at: null })} />
        <Cell label={t("الشارع والمبنى", "Street and building")} value={f.line} onChangeText={(line) => set({ line })} error={bad.line} /><Cell label={t("من يسلّم السائق", "Who hands over")} value={f.contactName} onChangeText={(contactName) => set({ contactName })} error={bad.contactName} autoComplete="name" /><Cell label={t("هاتفه", "Phone")} value={f.phone} onChangeText={(phone) => set({ phone })} error={bad.phone} ltr keyboardType="phone-pad" />
      </Form>
      <Tick checked={f.isDefault} onChange={(isDefault) => set({ isDefault })} label={t("اجعله الأساسي", "Make it the default")} />
      {a ? <Btn kind="bare" icon="trash" label={t("احذف العنوان", "Delete this address")} onPress={() => setDel(true)} /> : null}
      <PlacePick open={map} onClose={() => setMap(false)} start={point} title={t("باب المتجر", "The store's door")} onPick={(at) => set({ at })} />
      <Confirm open={del} onClose={() => setDel(false)} bad busy={remove.isPending} title={t("تحذف العنوان؟", "Delete this address?")} body={t("البوليصات السابقة تبقى كما هي.", "Earlier waybills stay as they are.")} yes={t("احذفه", "Delete it")} no={t("تراجع", "Go back")} onYes={() => { setDel(false); remove.mutate(); }} />
    </Screen>
  );
}
