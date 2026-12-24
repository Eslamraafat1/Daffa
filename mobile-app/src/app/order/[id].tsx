import { useMutation } from "@tanstack/react-query";
import * as Clipboard from "expo-clipboard";
import { randomUUID } from "expo-crypto";
import { Image } from "expo-image";
import { Redirect, router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Share, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { ACTIVE_DELIVERY, canTransition, FAIL_REASONS, FINAL_STATUSES, formatMoney, NATIONAL_ADDRESS_ERROR, normalizeNationalAddress, type OrderDTO, type OrderStatus } from "@/contract";
import { Status, Timeline, Waybill } from "@/features/waybill";
import { api, fileSource } from "@/lib/api";
import { trackUrl } from "@/lib/config";
import { useMe, useOrder, useProof } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { iso, useI18n, when } from "@/lib/i18n";
import { queryClient } from "@/lib/query";
import { RouteMap } from "@/map/map";
import { Cell, Form } from "@/ui/form";
import { Icon } from "@/ui/icon";
import { Morph } from "@/ui/morph";
import { Confirm, toast } from "@/ui/overlay";
import { Btn, IconBtn, Tap } from "@/ui/press";
import { Screen, Section, State } from "@/ui/screen";
import { SIGN_H, SIGN_W } from "@/ui/signature";
import { Stamp } from "@/ui/stamp";
import { Print, T } from "@/ui/text";
import { Lead, Paper, useTheme } from "@/ui/theme";

/** The merchant's copy: where the parcel is, what can still be done about it, and proof at the end. */
export default function OrderPage() {
  const { data: me } = useMe(), { id } = useLocalSearchParams<{ id: string }>();
  if (me === null) return <Redirect href="/" />;
  if (me?.role === "driver") return <Redirect href={`/driver/stop/${id}`} />;
  return <Lead copy="pink"><Detail id={id} /></Lead>;
}
type Act = Extract<OrderStatus, "cancelled" | "rescheduled" | "returning" | "confirmed">;
function Detail({ id }: { id: string }) {
  const { t, lang, pick } = useI18n(), q = useOrder(id), o = q.order, [act, setAct] = useState<Act | null>(null), [key, setKey] = useState(() => randomUUID()), [national, setNational] = useState(""), missing = o?.status === "draft" && o.country === "SA" && !o.nationalAddress && !normalizeNationalAddress(national), done = o?.status === "delivered", moving = !!o && ACTIVE_DELIVERY.includes(o.status), over = !!o && FINAL_STATUSES.includes(o.status);
  const go = useMutation({ mutationFn: (to: Act) => api<OrderDTO>("POST", `/orders/${o!.id}/move`, { body: { to, ...(to === "confirmed" && national ? { nationalAddress: national } : {}) }, key }), onSettled: () => setKey(randomUUID()), onSuccess: (n) => { feel.ok(); setAct(null); queryClient.setQueryData(["order", id], n); for (const k of ["orders", "overview", "wallet"]) void queryClient.invalidateQueries({ queryKey: [k] }); void q.refetch(); toast({ cancelled: t("أُلغيت البوليصة", "Waybill cancelled"), rescheduled: t("سنعيد المحاولة", "We'll try again"), returning: t("الطرد في طريقه إليك", "The parcel is coming back to you"), confirmed: t("أُكّدت البوليصة", "Waybill confirmed") }[n.status as Act] ?? t("تم", "Done")); }, onError: (e) => { setAct(null); toast(errorText(e), true); void q.refetch(); } });
  const share = () => { if (o) { const link = trackUrl(o.code, lang); void Share.share({ message: t(`شحنتك من ${o.merchantName}. تابعها هنا: ${link}`, `Your parcel from ${o.merchantName}. Follow it here: ${link}`) }); } };
  const driver = o?.driverPosition, can = (s: Act) => !!o && canTransition(o.status, s);
  const foot = !o ? null : o.status === "delivery_failed" ? <View style={{ flexDirection: "row", gap: 10 }}><Btn kind="line" icon="returns" label={t("أرجعه إليّ", "Send it back")} onPress={() => setAct("returning")} style={{ flex: 1 }} /><Btn icon="clock" label={t("أعد المحاولة", "Try again")} onPress={() => setAct("rescheduled")} style={{ flex: 1.2 }} /></View> : o.status === "draft" ? <Btn label={t("أكّد البوليصة", "Confirm the waybill")} disabled={missing} onPress={() => setAct("confirmed")} /> : over ? null : <Btn icon="share" label={t("أرسل رابط التتبع", "Share the tracking link")} onPress={share} />;
  return (
    <Screen title={o?.recipientName} right={o ? <IconBtn name="copy" label={t("انسخ رمز الشحنة", "Copy the parcel code")} onPress={() => { void Clipboard.setStringAsync(o.code); toast(t("نُسخ الرمز", "Code copied")); }} /> : undefined} pad={false} foot={foot} onRefresh={() => void q.refetch()} refreshing={q.isRefetching && !q.isPending}
      head={o ? <View style={{ gap: 3 }}><Status status={o.status} size={20} /><T>{o.status === "delivery_failed" && o.failReason ? `${pick(FAIL_REASONS[o.failReason])}. ` : ""}{o.driverName ? t(`السائق ${o.driverName}`, `Driver ${o.driverName}`) : t(`كُتبت ${when(o.createdAt, lang)}`, `Written ${when(o.createdAt, lang)}`)}</T></View> : undefined}>
      <State q={{ ...q, data: o }}>{o ? <>
        {!over ? <View style={{ marginTop: 10 }}><RouteMap height={300} route={[o.pickup, ...(driver && moving ? [[driver.lng, driver.lat] as [number, number]] : []), o.dropoff]} pins={[{ id: "from", at: o.pickup, kind: "pickup", name: o.pickupLabel }, { id: "to", at: o.dropoff, kind: "dropoff", name: o.recipientName }, ...(driver && moving ? [{ id: "driver", at: [driver.lng, driver.lat] as [number, number], kind: "driver" as const, name: o.driverName ?? t("السائق", "Driver") }] : [])]} /></View> : null}
        <View style={{ padding: 20, gap: 20 }}>
          {done ? <Delivered o={o} /> : null}
          {o.status === "draft" && o.country === "SA" && !o.nationalAddress ? <><Form><Cell label={t("العنوان الوطني المختصر للمستلم", "Recipient's short national address")} value={national} onChangeText={(v) => setNational(v.toUpperCase())} ltr print autoCapitalize="characters" autoCorrect={false} maxLength={12} placeholder="RHMA3184" /></Form>{missing ? <T kind="small">{pick(NATIONAL_ADDRESS_ERROR)}</T> : null}</> : null}
          {o.deliveryPin && !over ? <Pin code={o.deliveryPin} /> : null}
          <Morph id={o.id}><Waybill o={o} copy="pink">{<View style={{ paddingHorizontal: 14, paddingBottom: 14, paddingTop: 4, flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}><T kind="small" weight="mid">{t("أجرة الشحن", "Shipping fee")}</T><T weight="bold" size={18}>{iso(formatMoney(o.priceMinor, o.currency, lang))}</T></View>}</Waybill></Morph>
          {o.events?.length ? <Section title={t("رحلة الطرد", "The parcel's journey")}><Timeline events={o.events} /></Section> : null}
          {can("cancelled") ? <Btn kind="bare" label={t("ألغِ البوليصة", "Cancel the waybill")} onPress={() => setAct("cancelled")} /> : null}
          {over ? <Btn kind="line" icon="chat" label={t("مشكلة في هذه الشحنة؟", "A problem with this parcel?")} onPress={() => router.push({ pathname: "/support/new", params: { code: o.code } })} /> : null}
        </View>
        <Confirm open={!!act} onClose={() => setAct(null)} busy={go.isPending} onYes={() => { if (act) go.mutate(act); }} no={t("تراجع", "Go back")} {...(act === "cancelled" ? { bad: true, title: t("تلغي البوليصة؟", "Cancel this waybill?"), body: t("يتوقف البحث عن سائق ولا تُحسب عليك أجرة.", "We stop looking for a driver and you aren't charged."), yes: t("ألغها", "Cancel it") } : act === "returning" ? { title: t("نرجعه إليك؟", "Send it back to you?"), body: t(`يعيده السائق إلى ${o.pickupLabel}. قد تُحسب أجرة إرجاع حسب تسعير بلدك.`, `The driver brings it back to ${o.pickupLabel}. A return fee may apply under your country's pricing.`), yes: t("أرجعه", "Send it back") } : act === "confirmed" ? { title: t("تؤكد البوليصة؟", "Confirm this waybill?"), body: t("نبدأ البحث عن سائق فورًا.", "We start looking for a driver right away."), yes: t("أكّد", "Confirm") } : { title: t("نعيد المحاولة؟", "Try again?"), body: t("كلّم المستلم أولًا وتأكد من الموعد. يعيد السائق المحاولة بالطرد نفسه.", "Call the recipient first and agree on a time. The driver tries again with the same parcel."), yes: t("أعد المحاولة", "Try again") })} />
      </> : null}</State>
    </Screen>
  );
}
function Pin({ code }: { code: string }) {
  const { t } = useI18n(), { c } = useTheme(), [show, setShow] = useState(false);
  return <Tap onPress={() => setShow(!show)} accessibilityLabel={show ? `${t("رمز التسليم", "Delivery code")} ${code.split("").join(" ")}` : t("أظهر رمز التسليم", "Show the delivery code")}><View style={{ flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1.5, borderStyle: "dashed", borderColor: c.ink, borderRadius: 3, padding: 14 }}><Icon name="key" size={24} /><View style={{ flex: 1 }}><T weight="bold">{t("رمز التسليم", "Delivery code")}</T><T kind="small">{t("يعطيه المستلم للسائق عند الباب فقط.", "The recipient gives it to the driver, only at the door.")}</T></View>{show ? <Print size={32}>{code}</Print> : <Icon name="eye" />}</View></Tap>;
}
function Delivered({ o }: { o: OrderDTO }) {
  const { t, lang } = useI18n(), { c } = useTheme(), p = useProof(o.id, true).data;
  return (
    <Paper style={{ padding: 18, gap: 14, overflow: "hidden" }}>
      <View style={{ paddingVertical: 10 }}><Stamp text={t("تم التسليم", "Delivered")} size={34} delay={260} /></View>
      {p?.signaturePath ? <View style={{ borderBottomWidth: 1.5, borderColor: c.line }}><Svg width="100%" style={{ aspectRatio: SIGN_W / SIGN_H }} viewBox={`0 0 ${SIGN_W} ${SIGN_H}`} accessibilityLabel={t("توقيع المستلم", "Recipient's signature")}><Path d={p.signaturePath} stroke={c.carbon} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /></Svg></View> : null}
      {p?.fileKey ? <Image source={fileSource(p.fileKey)} style={{ width: "100%", aspectRatio: 1.4, borderRadius: 3 }} contentFit="cover" accessibilityLabel={t("صورة التسليم", "Delivery photo")} /> : null}
      <T center weight="mid">{[o.deliveredAt ? when(o.deliveredAt, lang) : null, p?.recipientName ? t(`استلمه ${p.recipientName}`, `Received by ${p.recipientName}`) : null, p?.type === "code" ? t("برمز التسليم", "with the delivery code") : null].filter(Boolean).join(lang === "ar" ? "، " : ", ")}</T>
    </Paper>
  );
}
