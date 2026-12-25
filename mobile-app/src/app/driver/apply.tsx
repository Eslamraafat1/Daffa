import * as WebBrowser from "expo-web-browser";
import { useMutation } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { DOC_TYPES, normalizePhone, toLatinDigits, type Me, type VehicleType } from "@/contract";
import { brand } from "@/contract/brand";
import { PhotoCapture } from "@/features/camera";
import { CityPick, CountryPick } from "@/features/country";
import { leave } from "@/features/session";
import { SITE_URL } from "@/lib/config";
import { api } from "@/lib/api";
import { useCountries, useMe, type Country } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { useI18n } from "@/lib/i18n";
import { DOC_LABELS, VEHICLE_LABELS } from "@/lib/labels";
import { queryClient } from "@/lib/query";
import { uploadFile } from "@/lib/upload";
import { Cell, Cells, Form, Pick, Tick } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { toast } from "@/ui/overlay";
import { Btn, Tap } from "@/ui/press";
import { Screen, Section } from "@/ui/screen";
import { Stamp } from "@/ui/stamp";
import { T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";

export default function Apply() {
  const { data: me } = useMe();
  if (me === null || me?.driver?.status === "approved") return <Redirect href="/" />;
  if (!me) return null;
  return me.driver ? <Papers me={me} /> : <Details me={me} />;
}
function Details({ me }: { me: Me }) {
  const { t, pick, lang } = useI18n(), countries = useCountries(), viaPhone = me.email.endsWith(`@phone.${brand.domain}`);
  const [f, setF] = useState({ name: "", country: brand.homeCountry as Country["code"], cityId: null as string | null, phone: me.phone ?? "", vehicle: "car" as VehicleType, plate: "", capacity: "120", nationalId: "", agreed: false }), [bad, setBad] = useState<Record<string, string>>({}), set = (p: Partial<typeof f>) => setF((x) => ({ ...x, ...p }));
  const cityId = f.cityId ?? countries.data?.find((c) => c.code === f.country)?.cities[0]?.id ?? null, cap = Number(toLatinDigits(f.capacity));
  const send = useMutation({ mutationFn: async () => { if (viaPhone) await api("PATCH", "/me", { body: { name: f.name.trim() } }); return api<Me>("POST", "/me/driver", { body: { country: f.country, cityId, phone: f.phone, vehicle: f.vehicle, plate: f.plate.trim(), capacityKg: cap, nationalId: f.nationalId.trim(), agreed: true } }); }, onSuccess: (m) => { feel.ok(); queryClient.setQueryData(["me"], m); } });
  const submit = () => {
    const e: Record<string, string> = {}; if (viaPhone && f.name.trim().length < 2) e.name = t("اكتب اسمك.", "Enter your name."); if (!normalizePhone(f.phone, f.country)) e.phone = t("رقم غير صحيح لهذه الدولة.", "Not a valid number for this country."); if (f.plate.trim().length < 2) e.plate = t("اكتب رقم اللوحة.", "Enter the plate number."); if (!Number.isInteger(cap) || cap < 1 || cap > 3000) e.capacity = t("من 1 إلى 3000 كجم.", "From 1 to 3000 kg."); if (f.nationalId.trim().length < 5) e.nationalId = t("اكتب رقم الهوية كاملًا.", "Enter the full ID number."); if (!f.agreed) e.agreed = t("وافق على الشروط لتكمل.", "Accept the terms to continue.");
    setBad(e); if (!Object.keys(e).length && cityId) send.mutate();
  };
  return (
    <Screen copy="yellow" back={false} title={t("طلب الانضمام", "Driver application")} head={<T size={17}>{t("الخطوة 1 من 2. أنت ومركبتك.", "Step 1 of 2. You and your vehicle.")}</T>}>
      <Form>
        {viaPhone ? <Cell label={t("اسمك كما في الهوية", "Name as on your ID")} value={f.name} onChangeText={(name) => set({ name })} error={bad.name} autoComplete="name" /> : null}
        <Cells><CountryPick value={f.country} onChange={(country) => set({ country, cityId: null })} /><CityPick country={f.country} value={cityId} onChange={(id) => set({ cityId: id })} /></Cells>
        <Cell label={t("هاتفك", "Your phone")} value={f.phone} onChangeText={(phone) => set({ phone })} error={bad.phone} ltr keyboardType="phone-pad" autoComplete="tel" />
        <Cell label={t("رقم الهوية", "National ID number")} value={f.nationalId} onChangeText={(nationalId) => set({ nationalId })} error={bad.nationalId} ltr keyboardType="number-pad" />
      </Form>
      <T kind="small">{t("نحفظ آخر أربعة أرقام فقط من رقم الهوية.", "We store only the last four digits of the ID number.")}</T>
      <Form>
        <Pick label={t("المركبة", "Vehicle")} value={f.vehicle} onChange={(vehicle) => set({ vehicle, capacity: { bike: "20", car: "120", van: "800" }[vehicle] })} options={(["bike", "car", "van"] as const).map((v) => ({ value: v, label: pick(VEHICLE_LABELS[v]), icon: v }))} />
        <Cells><Cell label={t("رقم اللوحة", "Plate number")} value={f.plate} onChangeText={(plate) => set({ plate })} error={bad.plate} autoCapitalize="characters" /><Cell label={t("الحمولة بالكيلو", "Capacity, kg")} value={f.capacity} onChangeText={(capacity) => set({ capacity })} error={bad.capacity} ltr keyboardType="number-pad" /></Cells>
      </Form>
      <View><Tick checked={f.agreed} onChange={(agreed) => set({ agreed })} label={t("بياناتي صحيحة، وأوافق على شروط السائقين.", "My details are correct and I accept the driver terms.")} />{bad.agreed ? <T kind="small" tone="bad">{bad.agreed}</T> : null}<Btn kind="bare" label={t("اقرأ شروط السائقين", "Read the driver terms")} onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/${lang}/terms#drivers`)} /></View>
      {send.error ? <T tone="bad" weight="mid">{errorText(send.error)}</T> : null}
      <Btn label={t("تابع إلى المستندات", "Continue to documents")} busy={send.isPending} onPress={submit} />
      <Btn kind="bare" label={t("اخرج من الحساب", "Sign out")} onPress={() => void leave()} />
    </Screen>
  );
}
function Papers({ me }: { me: Me }) {
  const { t, pick } = useI18n(), { c } = useTheme(), docs = me.driver!.documents, status = me.driver!.status, refetch = useMe().refetch, [open, setOpen] = useState<(typeof DOC_TYPES)[number] | null>(null), left = DOC_TYPES.filter((d) => !docs.some((x) => x.type === d && x.status !== "rejected")).length;
  const save = async (uri: string) => { try { const fileKey = await uploadFile(uri); queryClient.setQueryData(["me"], await api<Me>("POST", "/driver/documents", { body: { type: open, fileKey } })); feel.ok(); } catch (e) { toast(errorText(e), true); throw e; } };
  const head = status === "suspended" ? t("حسابك موقوف. راسل الدعم.", "Your account is suspended. Contact support.") : status === "in_review" && !left ? t("نراجع مستنداتك. يصلك إشعار بالنتيجة.", "We're reviewing your documents. You'll get a notification.") : t(`الخطوة 2 من 2. بقي ${left} من 4.`, `Step 2 of 2. ${left} of 4 left.`);
  return (
    <Screen copy="yellow" back={false} title={t("مستنداتك", "Your documents")} head={<T size={17}>{head}</T>} onRefresh={() => void refetch()}>
      {status === "in_review" && !left ? <View style={{ paddingVertical: 22 }}><Stamp text={t("قيد المراجعة", "In review")} size={30} delay={250} /></View> : null}
      <Section title={t("صوّر الأصل، لا نسخة", "Photograph the originals")}>
        <Paper>{DOC_TYPES.map((d, i) => { const doc = docs.find((x) => x.type === d), ok = doc?.status === "approved", no = doc?.status === "rejected"; return (
          <Tap key={d} disabled={ok} onPress={() => setOpen(d)} style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 14, minHeight: 74, borderTopWidth: i ? 1 : 0, borderColor: c.line, opacity: 1 }}>
            <Icon name={d === "portrait" ? "user" : d === "vehicle_registration" ? "car" : "doc"} size={28} /><View style={{ flex: 1 }}><T weight="bold">{pick(DOC_LABELS[d]!)}</T><T kind="small" tone={no ? "bad" : ok ? "ok" : "inkMuted"}>{!doc ? t("لم تُرفع بعد", "Not added yet") : no ? (doc.note ?? t("مرفوضة. أعد تصويرها.", "Rejected. Take it again.")) : ok ? t("معتمدة", "Approved") : t("وصلتنا، قيد المراجعة", "Received, in review")}</T></View><Icon name={ok || (doc && !no) ? "check" : "camera"} tone={ok ? "ok" : no ? "bad" : "carbon"} />
          </Tap>); })}</Paper>
      </Section>
      <Btn kind="line" icon="chat" label={t("اسأل الدعم", "Ask support")} onPress={() => router.push("/support")} />
      <Btn kind="bare" label={t("حسابي", "My account")} onPress={() => router.push("/profile")} />
      <PhotoCapture open={!!open} onClose={() => setOpen(null)} shot={open === "portrait" ? "portrait" : "document"} title={open ? pick(DOC_LABELS[open]!) : ""} gallery why={t("لتصوير مستنداتك وإرسالها إلى فريق المراجعة فقط.", "To photograph your documents and send them to our review team only.")} onPhoto={save} />
    </Screen>
  );
}
