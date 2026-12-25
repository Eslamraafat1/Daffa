import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View } from "react-native";
import { FAIL_REASONS, formatMoney } from "@/contract";
import { Contact } from "@/features/contact";
import { Status, Waybill } from "@/features/waybill";
import { useOrder } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { feel } from "@/lib/feel";
import { iso, useI18n } from "@/lib/i18n";
import { spot } from "@/location/spot";
import { jobById, move } from "@/queue";
import { Icon } from "@/ui/icon";
import { Morph } from "@/ui/morph";
import { Confirm, toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { Screen, State } from "@/ui/screen";
import { Stamp } from "@/ui/stamp";
import { Amount } from "@/ui/amount";
import { T } from "@/ui/text";
import { ApiFail } from "@/lib/fail";

export default function Stop() {
  const { id } = useLocalSearchParams<{ id: string }>(), { t, lang, pick } = useI18n(), q = useOrder(id), o = q.order, [busy, setBusy] = useState(false), [handBack, setHandBack] = useState(false);
  const pickup = o?.status === "assigned" || o?.status === "returning";
  async function go() {
    if (!o) return; setBusy(true); const at = await spot();
    if (o.status === "picked_up") await move(o, { to: "in_transit", ...at });
    const r = await move(o, { to: "out_for_delivery", ...at }); setBusy(false);
    if (r.outcome === "rejected") { const e = jobById(r.id)?.error; toast(errorText(new ApiFail(409, e?.code ?? "illegal_transition", "")), true); } else feel.ok();
  }
  async function giveBack() { if (!o) return; setBusy(true); const r = await move(o, { to: "returned", ...(await spot()) }); setBusy(false); setHandBack(false); if (r.outcome !== "rejected") { feel.stamp(); router.back(); } else toast(t("لم تُسجَّل الإعادة. راجع حالة الشحنة.", "The return wasn't recorded. Check the parcel's status."), true); }
  const foot = !o ? null
    : o.status === "assigned" ? <Btn icon="scan" label={t("امسح الباركود واستلم", "Scan the barcode to collect")} onPress={() => router.push({ pathname: "/scan", params: { expect: o.id } })} />
    : ["picked_up", "in_transit", "rescheduled"].includes(o.status) ? <Btn icon="van" label={t("انطلق للتسليم", "Head out to deliver")} busy={busy} onPress={() => void go()} />
    : o.status === "out_for_delivery" ? <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 10 }}><Btn kind="line" label={t("تعذّر", "Can't deliver")} onPress={() => router.push(`/driver/fail/${o.id}`)} style={{ flex: 1 }} /><Btn icon="signature" label={t("سلّم الطرد", "Hand over")} onPress={() => router.push(`/driver/proof/${o.id}`)} style={{ flex: 1.4 }} /></View>
    : o.status === "returning" ? <Btn icon="returns" label={t("أعدت الطرد للتاجر", "Returned to the merchant")} busy={busy} onPress={() => setHandBack(true)} /> : null;
  return (
    <Screen title={o ? (pickup ? o.pickupLabel : o.recipientName) : ""} foot={foot} onRefresh={() => void q.refetch()} head={o ? <View style={{ gap: 2 }}><Status status={o.status} unsynced={o.unsynced} size={16} />{!pickup && o.codMinor > 0 && o.status !== "delivered" ? <View style={{ marginTop: 6 }}><T weight="mid" tone="inkMuted">{t("حصّل من المستلم", "Collect from the recipient")}</T><Amount size={42}>{iso(formatMoney(o.codMinor, o.currency, lang))}</Amount></View> : null}</View> : undefined}>
      <State q={{ ...q, data: o }}>{o ? <>
        {o.status === "delivered" ? <View style={{ paddingVertical: 18 }}><Stamp text={t("تم التسليم", "Delivered")} size={32} delay={200} /></View> : null}
        {["delivered", "returned", "cancelled", "delivery_failed"].includes(o.status) ? null : <Contact phone={pickup ? o.pickupPhone : o.recipientPhone} at={pickup ? o.pickup : o.dropoff} name={pickup ? o.pickupLabel : o.recipientName} text={pickup ? t(`مرحبًا، معك سائق دفّة لاستلام الشحنة ${o.code}.`, `Hello, this is your Daffa driver, here to collect parcel ${o.code}.`) : t(`مرحبًا ${o.recipientName}، معك سائق دفّة ومعي شحنتك ${o.code}.`, `Hello ${o.recipientName}, this is your Daffa driver with parcel ${o.code}.`)} />}
        {o.status === "delivery_failed" ? <View style={{ flexDirection: "row", gap: 12 }}><Icon name="alert" tone="bad" /><T style={{ flex: 1 }}>{o.failReason ? `${pick(FAIL_REASONS[o.failReason])}. ` : ""}{t("احتفظ بالطرد. يقرر التاجر: موعد جديد أو إرجاع.", "Keep the parcel. The merchant decides: a new time or a return.")}</T></View> : null}
        <Morph id={o.id}><Waybill o={o} copy="yellow" /></Morph>
        {o.driverPayoutMinor ? <T weight="mid" center tone="inkMuted">{t("أجرك عن هذه الشحنة", "Your pay for this parcel")} {iso(formatMoney(o.driverPayoutMinor, o.currency, lang))}</T> : null}
        <Btn kind="bare" icon="chat" label={t("مشكلة في هذه الشحنة؟", "A problem with this parcel?")} onPress={() => router.push({ pathname: "/support/new", params: { code: o.code } })} />
      </> : null}</State>
      <Confirm open={handBack} onClose={() => setHandBack(false)} title={t("سلّمت الطرد للتاجر بيدك؟", "Is the parcel back with the merchant?")} body={t("نسجّل الإرجاع وأجرك عنه، ولا يمكن التراجع.", "We record the return and your pay for it. This can't be undone.")} yes={t("نعم، أعدته", "Yes, it's back")} no={t("ليس بعد", "Not yet")} busy={busy} onYes={() => void giveBack()} />
    </Screen>
  );
}
