import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Share, View } from "react-native";
import Animated, { Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from "react-native-reanimated";
import { CURRENCIES, formatMoney, NATIONAL_ADDRESS_ERROR, normalizeNationalAddress, normalizePhone, orderInput, parseMoney, toLatinDigits, type OrderDTO, type Quote, type Service, type VehicleType } from "@/contract";
import { Chooser, CityPick } from "@/features/country";
import { PlacePick } from "@/features/place";
import { Waybill } from "@/features/waybill";
import { api } from "@/lib/api";
import { trackUrl } from "@/lib/config";
import { useAddresses, useCountries, useMe, useOrders, type Address } from "@/lib/data";
import { clearDraft, draft, type Draft } from "@/lib/draft";
import { errorText } from "@/lib/errors";
import { ApiFail } from "@/lib/fail";
import { feel } from "@/lib/feel";
import { iso, useI18n } from "@/lib/i18n";
import { SERVICE_LABELS, VEHICLE_LABELS } from "@/lib/labels";
import { queryClient } from "@/lib/query";
import { Barcode } from "@/ui/barcode";
import { Cell, Cells, Form, Pick } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { Btn, Tap } from "@/ui/press";
import { Empty, goBack, Screen, State } from "@/ui/screen";
import { Stamp } from "@/ui/stamp";
import { Amount } from "@/ui/amount";
import { TearStub } from "@/ui/tear";
import { Print, T } from "@/ui/text";
import { Paper, useTheme } from "@/ui/theme";

type Price = Quote & { distanceM: number };
type Ready = { sender: Address; cityId: string; weightG: number; codMinor: number };
const SERVICES: Service[] = ["same_day", "next_day", "intercity"];
export default function NewOrder() {
  const { t } = useI18n(), { data: me } = useMe(), addresses = useAddresses(), countries = useCountries(), d = draft.useValue((x) => x), [step, setStep] = useState<"write" | "print">("write"), [made, setMade] = useState<OrderDTO | null>(null);
  const cur = me?.merchant?.currency ?? "EGP", sender = addresses.data?.find((a) => a.id === d.pickupAddressId) ?? addresses.data?.[0], cities = countries.data?.find((c) => c.code === me?.merchant?.country)?.cities ?? [];
  const cityId = cities.some((c) => c.id === d.cityId) ? d.cityId! : (sender?.cityId ?? null), kilos = Number(toLatinDigits(d.weight).replace(",", ".")), weightG = Math.round(kilos * 1000), codMinor = d.cod.trim() ? parseMoney(d.cod, cur) : 0;
  const ready: Ready | null = sender && cityId && weightG >= 1 && weightG <= 1_500_000 && codMinor !== null ? { sender, cityId, weightG, codMinor } : null;
  const ask = ready ? { pickupAddressId: ready.sender.id, cityId: ready.cityId, ...(d.at ? { lng: d.at[0], lat: d.at[1] } : {}), service: d.service, vehicle: d.vehicle, weightG, codMinor: ready.codMinor } : null;
  const price = useQuery({ queryKey: ["quote", ask], enabled: !!ask && !made, staleTime: 60_000, retry: 1, placeholderData: keepPreviousData, queryFn: () => api<Price>("POST", "/orders/quote", { body: ask }) });
  if (made) return <Made o={made} again={() => { setMade(null); setStep("write"); }} />;
  if (addresses.data && !sender) return <Screen title={t("بوليصة جديدة", "New waybill")} close><Empty title={t("من أين يستلم السائق؟", "Where should the driver collect?")} body={t("أضف عنوان متجرك مرة واحدة، ثم تكتب كل بوليصة في أقل من دقيقة.", "Add your store's address once. After that each waybill takes under a minute.")} action={<Btn label={t("أضف عنوان الاستلام", "Add the pickup address")} onPress={() => router.push("/merchant/address/new")} />} /></Screen>;
  if (!sender) return <Screen title={t("بوليصة جديدة", "New waybill")} close><State q={addresses}>{null}</State></Screen>;
  if (step === "print" && ready && price.data) return <Printed d={d} r={ready} price={price.data} cities={cities} back={() => setStep("write")} onMade={(o) => { clearDraft(true); setMade(o); }} />;
  return <Write {...{ d, sender, cityId, ready, codMinor, weightG, price }} addresses={addresses.data!} city={cities.find((c) => c.id === cityId)} country={me?.merchant?.country ?? "EG"} currency={cur} onReady={() => setStep("print")} />;
}
type WriteProps = { d: Draft; sender: Address; addresses: Address[]; cityId: string | null; city?: { lat: number; lng: number }; country: string; currency: Price["currency"]; ready: Ready | null; codMinor: number | null; weightG: number; price: { data?: Price; error: unknown; isFetching: boolean }; onReady: () => void };
function Write({ d, sender, addresses, cityId, city, country, currency, ready, codMinor, weightG, price, onReady }: WriteProps) {
  const { t, lang, pick } = useI18n(), { c } = useTheme(), saudi = country === "SA", [bad, setBad] = useState<Record<string, string>>({}), [map, setMap] = useState(false), [more, setMore] = useState(!!d.notes || !!d.landmark), past = useOrders({ limit: 20 }).data?.pages[0]?.items ?? [];
  const set = (p: Partial<Draft>) => { draft.set(p); const k = Object.keys(p); if (k.some((x) => bad[x])) setBad(Object.fromEntries(Object.entries(bad).filter(([x]) => !k.includes(x)))); };
  /* People ship to the same customers. Two letters bring back someone already served, with their door. */
  const typed = d.recipientName.trim().toLowerCase(), known = typed.length < 2 ? [] : past.filter((o, i) => o.recipientName.toLowerCase().includes(typed) && o.recipientPhone !== d.recipientPhone && past.findIndex((x) => x.recipientPhone === o.recipientPhone) === i).slice(0, 2);
  const cities = useCountries().data?.find((x) => x.code === country)?.cities ?? [];
  function next() {
    const e: Record<string, string> = {};
    if (d.recipientName.trim().length < 2) e.recipientName = t("لمن الطرد؟", "Who is it for?"); if (!normalizePhone(d.recipientPhone, country)) e.recipientPhone = t("رقم غير صحيح لهذه الدولة.", "Not a valid number for this country."); if (d.addressLine.trim().length < 4) e.addressLine = t("اكتب الشارع ورقم المبنى.", "Enter the street and building."); if (saudi && !normalizeNationalAddress(d.nationalAddress)) e.nationalAddress = pick(NATIONAL_ADDRESS_ERROR); if (d.contents.trim().length < 2) e.contents = t("ماذا في الطرد؟", "What's inside?"); if (!(weightG >= 1 && weightG <= 1_500_000)) e.weight = t("وزن غير صحيح.", "Not a valid weight."); if (codMinor === null) e.cod = t("مبلغ غير صحيح.", "Not a valid amount.");
    setBad(e); if (Object.keys(e).length) feel.no(); else if (ready && price.data) onReady();
  }
  return (
    <Screen title={t("بوليصة جديدة", "New waybill")} close foot={
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <View style={{ flex: 1 }} accessibilityLiveRegion="polite"><T kind="label">{t("سعر الشحن شامل الضريبة", "Shipping, tax included")}</T><Amount kind="title" size={25} style={{ opacity: price.isFetching ? 0.55 : 1 }}>{price.data ? iso(formatMoney(price.data.priceMinor, price.data.currency, lang)) : "—"}</Amount></View>
        <Btn label={t("اطبع البوليصة", "Print the waybill")} disabled={!price.data} onPress={next} />
      </View>}>
      <Form>
        <Chooser label={t("يستلم السائق من", "Driver collects from")} value={sender.id} onChange={(id) => (id === "new" ? router.push("/merchant/address/new") : set({ pickupAddressId: id }))} items={[...addresses.map((a) => ({ id: a.id, name: a.label })), { id: "new", name: t("+ عنوان جديد", "+ New address") }]} />
      </Form>
      <Form>
        <Cell label={t("اسم المستلم", "Recipient's name")} value={d.recipientName} onChangeText={(recipientName) => set({ recipientName })} error={bad.recipientName} autoComplete="off" />
        {known.map((o) => <Tap key={o.id} onPress={() => set({ recipientName: o.recipientName, recipientPhone: o.recipientPhone, addressLine: o.addressLine, landmark: o.landmark ?? "", nationalAddress: o.nationalAddress ?? "", at: o.dropoff, cityId: cities.find((x) => x.nameEn === o.cityEn)?.id ?? d.cityId })} style={{ flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 12, borderEndWidth: 1, borderBottomWidth: 1, borderColor: c.line, backgroundColor: c.sunk }}><Icon name="clock" size={18} tone="carbon" /><View style={{ flex: 1 }}><T weight="bold" numberOfLines={1}>{o.recipientName}</T><T kind="small" numberOfLines={1}>{o.addressLine}</T></View><T weight="bold" tone="carbon" size={14}>{t("استخدمه", "Use")}</T></Tap>)}
        <Cell label={t("هاتفه", "Phone")} value={d.recipientPhone} onChangeText={(recipientPhone) => set({ recipientPhone })} error={bad.recipientPhone} ltr keyboardType="phone-pad" />
        <Cells><CityPick country={country} value={cityId} onChange={(id) => set({ cityId: id, at: null })} /><Tap onPress={() => setMap(true)} accessibilityLabel={d.at ? t("الباب محدد على الخريطة. اضغط للتعديل", "Door set on the map. Press to change") : t("حدد الباب على الخريطة", "Set the door on the map")} style={{ flexGrow: 1, flexBasis: 0, minHeight: 66, borderEndWidth: 1, borderBottomWidth: 1, borderColor: c.line, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingHorizontal: 10 }}><Icon name={d.at ? "check" : "pin"} size={22} tone={d.at ? "ok" : "carbon"} weight={2.4} /><T weight="bold" size={14.5} tone={d.at ? "ok" : "carbon"} style={{ flexShrink: 1 }}>{d.at ? t("الباب محدد", "Door is set") : t("حدده على الخريطة", "Set it on the map")}</T></Tap></Cells>
        <Cell label={t("الشارع والمبنى والشقة", "Street, building, flat")} value={d.addressLine} onChangeText={(addressLine) => set({ addressLine })} error={bad.addressLine} />
        {saudi ? <Cell label={t("العنوان الوطني المختصر", "Short national address")} value={d.nationalAddress} onChangeText={(v) => set({ nationalAddress: v.toUpperCase() })} error={bad.nationalAddress} ltr print autoCapitalize="characters" autoCorrect={false} maxLength={12} placeholder="RHMA3184" /> : null}
        {more ? <><Cell label={t("علامة مميزة (اختياري)", "Landmark (optional)")} value={d.landmark} onChangeText={(landmark) => set({ landmark })} maxLength={160} /><Cell label={t("ملاحظة للسائق (اختياري)", "Note for the driver (optional)")} value={d.notes} onChangeText={(notes) => set({ notes })} maxLength={400} /></> : null}
      </Form>
      {more ? null : <Tap onPress={() => setMore(true)} style={{ minHeight: 44, justifyContent: "center", alignSelf: "flex-start", marginTop: -14, marginBottom: -12 }}><T weight="bold" tone="carbon">{t("+ علامة مميزة أو ملاحظة للسائق", "+ Landmark or note for the driver")}</T></Tap>}
      <Form>
        <Cells><Cell grow={1.8} label={t("ماذا في الطرد؟", "What's inside?")} value={d.contents} onChangeText={(contents) => set({ contents })} error={bad.contents} maxLength={120} /><Cell label={t("الوزن، كجم", "Weight, kg")} value={d.weight} onChangeText={(weight) => set({ weight })} error={bad.weight} ltr print keyboardType="decimal-pad" /></Cells>
        <Cell label={t("نحصّل من المستلم (اتركه فارغًا إن دفع)", "Collect from the recipient (blank if paid)")} value={d.cod} onChangeText={(cod) => set({ cod })} error={bad.cod} ltr print keyboardType="decimal-pad" placeholder="0" after={<T weight="mid" tone="inkMuted">{CURRENCIES[currency][lang]}</T>} />
        <Pick label={t("متى يصل؟", "When should it arrive?")} value={d.service} onChange={(service) => set({ service })} options={SERVICES.map((s) => ({ value: s, label: pick(SERVICE_LABELS[s]) }))} />
        <Pick<VehicleType> label={t("ما الذي يتسع له؟", "What does it need?")} value={d.vehicle} onChange={(vehicle) => set({ vehicle })} options={(["bike", "car", "van"] as const).map((v) => ({ value: v, label: pick(VEHICLE_LABELS[v]), icon: v }))} />
      </Form>
      {price.error ? <T tone="bad" weight="mid">{errorText(price.error)}</T> : null}
      <PlacePick open={map} onClose={() => setMap(false)} title={t("باب المستلم", "The recipient's door")} start={d.at ?? (city ? [city.lng, city.lat] : [sender.lng, sender.lat])} onPick={(at) => set({ at })} />
    </Screen>
  );
}
const LINES: Record<Quote["lines"][number]["key"], { ar: string; en: string }> = { base: { ar: "الأساس", en: "Base" }, distance: { ar: "المسافة", en: "Distance" }, weight: { ar: "الوزن", en: "Weight" }, zone: { ar: "المنطقة", en: "Zone" }, cod: { ar: "التحصيل النقدي", en: "Cash handling" }, tax: { ar: "الضريبة", en: "Tax" } };
/** The form is printed. Tearing its stub is the order. */
function Printed({ d, r, price, cities, back, onMade }: { d: Draft; r: Ready; price: Price; cities: { id: string; nameAr: string; nameEn: string }[]; back: () => void; onMade: (o: OrderDTO) => void }) {
  const { t, lang, pick } = useI18n(), { c } = useTheme(), [key] = useState(() => randomUUID()), [tries, setTries] = useState(0), city = cities.find((x) => x.id === r.cityId);
  const send = useMutation({
    mutationFn: () => api<OrderDTO>("POST", "/orders", { key, body: orderInput.parse({ pickupAddressId: r.sender.id, service: d.service, vehicle: d.vehicle, recipientName: d.recipientName, recipientPhone: d.recipientPhone, cityId: r.cityId, addressLine: d.addressLine, ...(d.landmark.trim() ? { landmark: d.landmark } : {}), ...(d.nationalAddress.trim() ? { nationalAddress: d.nationalAddress } : {}), ...(d.at ? { lng: d.at[0], lat: d.at[1] } : {}), contents: d.contents, weightG: r.weightG, codMinor: r.codMinor, ...(d.notes.trim() ? { notes: d.notes } : {}) }) }),
    onSuccess: (o) => { queryClient.setQueryData(["order", o.id], o); for (const k of ["orders", "overview"]) void queryClient.invalidateQueries({ queryKey: [k] }); onMade(o); }, onError: () => setTries((n) => n + 1),
  });
  return (
    <Screen title={t("راجعها ثم اقطعها", "Check it, then tear it")} onBack={back}>
      {send.error ? <View style={{ borderWidth: 2, borderColor: c.bad, borderRadius: 3, padding: 14, gap: 8, backgroundColor: c.surface }}><T weight="bold" tone="bad" accessibilityLiveRegion="assertive">{errorText(send.error)}</T>{send.error instanceof ApiFail && send.error.status === 422 ? <Btn small kind="line" label={t("عدّل البوليصة", "Edit the waybill")} onPress={back} /> : null}</View> : null}
      <PrintOut><Waybill copy="pink" o={{ recipientName: d.recipientName, recipientPhone: d.recipientPhone, cityAr: city?.nameAr ?? "", cityEn: city?.nameEn ?? "", addressLine: d.addressLine, landmark: d.landmark || null, nationalAddress: normalizeNationalAddress(d.nationalAddress), pickupLabel: r.sender.label, pickupLine: r.sender.line, contents: d.contents, weightG: r.weightG, codMinor: r.codMinor, currency: price.currency, service: d.service, distanceM: price.distanceM, notes: d.notes || null }}>
        <TearStub key={tries} busy={send.isPending} onTear={() => send.mutate()} label={t("اسحب لتقطع البوليصة وتؤكد", "Drag to tear it off and confirm")} tapLabel={t("أو اضغط هنا للتأكيد", "Or press here to confirm")}>
          <View><View style={{ flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}><T weight="mid">{t("تدفع للشحن", "You pay for shipping")}</T><View style={{ flex: 1 }}><Amount kind="title" size={30} end>{iso(formatMoney(price.priceMinor, price.currency, lang))}</Amount></View></View>
            <T kind="small" style={{ marginTop: 2 }}>{price.lines.filter((l) => l.minor > 0).map((l) => `${pick(LINES[l.key])} ${iso(formatMoney(l.minor, price.currency, lang, { symbol: false }))}`).join(lang === "ar" ? "، " : ", ")}</T></View>
        </TearStub>
      </Waybill></PrintOut>
    </Screen>
  );
}
/** Feeds out of a slot, the way a label printer does. */
function PrintOut({ children }: { children: React.ReactNode }) {
  const { c } = useTheme(), still = useReducedMotion(), h = useSharedValue(900), p = useSharedValue(still ? 1 : 0);
  useEffect(() => { if (!still) p.set(withTiming(1, { duration: 950, easing: Easing.bezier(0.25, 0.6, 0.3, 1) })); }, [p, still]);
  const feed = useAnimatedStyle(() => ({ transform: [{ translateY: (p.get() - 1) * h.get() }] })), clip = useAnimatedStyle(() => ({ overflow: p.get() < 1 ? ("hidden" as const) : ("visible" as const) }));
  return <View><View style={{ height: 10, borderRadius: 5, backgroundColor: c.ink, marginHorizontal: -6, zIndex: 2 }} aria-hidden /><Animated.View style={[{ marginTop: -5, paddingBottom: 30 }, clip]}><Animated.View onLayout={(e) => h.set(e.nativeEvent.layout.height)} style={feed}>{children}</Animated.View></Animated.View></View>;
}
function Made({ o, again }: { o: OrderDTO; again: () => void }) {
  const { t, lang } = useI18n(), link = trackUrl(o.code, lang);
  return (
    <Screen close onBack={() => (router.canGoBack() ? goBack() : router.replace("/merchant"))} title={t("البوليصة جاهزة", "The waybill is ready")} head={<View style={{ paddingVertical: 14 }}><Stamp text={t("مؤكَّد", "Confirmed")} size={42} delay={160} /></View>} foot={<><Btn icon="share" label={t("أرسل رابط التتبع للمستلم", "Send the tracking link")} onPress={() => void Share.share({ message: t(`شحنتك من ${o.merchantName} في الطريق إليك. تابعها هنا: ${link}`, `Your parcel from ${o.merchantName} is on its way. Follow it here: ${link}`) })} /><View style={{ flexDirection: "row", gap: 8 }}><Btn kind="line" label={t("تابعها", "Follow it")} onPress={() => router.replace(`/order/${o.id}`)} style={{ flex: 1 }} /><Btn kind="line" label={t("بوليصة أخرى", "Another one")} onPress={again} style={{ flex: 1 }} /></View></>}>
      <Paper style={{ padding: 18, gap: 8 }}><Barcode code={o.code} height={84} /><Print size={32} center>{o.code}</Print><T center kind="small">{t("اكتب هذا الرمز على الطرد أو الصق البوليصة. يمسحه السائق عند الاستلام.", "Write this code on the parcel or attach the waybill. The driver scans it at pickup.")}</T></Paper>
      <T>{t("نبحث الآن عن أقرب سائق يناسب الحمولة. يصلك إشعار حين يقبلها.", "We're finding the nearest driver with room for it. You'll be notified when one accepts.")}</T>
    </Screen>
  );
}
