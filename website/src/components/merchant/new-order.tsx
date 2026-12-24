"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { z } from "zod";
import { NATIONAL_ADDRESS_ERROR, normalizeNationalAddress, normalizePhone, parseMoney, SERVICES, toLatinDigits, VEHICLES, type OrderDTO, type OrderInput, type Quote } from "@/contract";
import { api, errText, newKey, useAct, useApi, type Address, type ApiFail, type Country } from "@/lib/api";
import { applyFields, both, Btn, ChoiceField, Code, Fold, group, km, Loading, MapView, Money, MoneyField, Note, PageHead, Panel, PhoneField, PRICE_LINES, Rows, SelectField, SERVICE_LABELS, TextField, useL, useMe, useZodForm, VEHICLE_LABELS, Waybill, waybillCodes, type LngLat } from "../portal";
import { AddressForm, cityName, useStoreCountry } from "./addresses";
import { hrefOf, openPrint, REFRESH } from "./common";

const grams = (s: string) => { const v = toLatinDigits(s).trim().replace("٫", ".").replace(",", "."); return /^\d+(\.\d{1,3})?$/.test(v) ? Math.round(Number(v) * 1000) : 0; };
export function NewOrder() {
  const { t } = useL(), country = useStoreCountry(), addresses = useApi<Address[]>("/addresses"), head = <PageHead back={{ href: "/merchant/orders", label: t({ ar: "الشحنات", en: "Orders" }) }} title={t({ ar: "شحنة جديدة", en: "New order" })} />;
  if (!country || !addresses.data) return <>{head}<Panel flush><Loading rows={9} /></Panel></>;
  if (!addresses.data.length) return <>{head}<Panel className="max-w-2xl" copy="pink" title={t({ ar: "أولًا: من أين نستلم؟", en: "First: where do we collect?" })}><AddressForm country={country} submit={t({ ar: "احفظ وأكمل الشحنة", en: "Save and continue" })} onDone={() => undefined} /></Panel></>;
  return <Form country={country} addresses={addresses.data} />;
}
function Form({ country, addresses }: { country: Country; addresses: Address[] }) {
  const { t, l } = useL(), me = useMe(), cur = country.currency, [pin, setPin] = useState<LngLat | null>(null), [map, setMap] = useState(false), [extra, setExtra] = useState(false), [done, setDone] = useState<OrderDTO | null>(null), touched = useRef(false), confirming = useRef(true), sa = country.code === "SA", idem = useRef({ sig: "", key: "" });
  const schema = useMemo(() => z.object({
    pickupAddressId: z.string().min(1), recipientName: z.string().trim().min(2).max(80), recipientPhone: z.string().trim().min(1).refine((v) => !!normalizePhone(v, country.code), both("رقم الجوال غير صحيح", "That mobile number isn't valid")), cityId: z.string().min(1), addressLine: z.string().trim().min(4).max(240), landmark: z.string().trim().max(160),
    nationalAddress: z.string().trim().refine((v) => !sa || (v ? !!normalizeNationalAddress(v) : !confirming.current), both(NATIONAL_ADDRESS_ERROR.ar, NATIONAL_ADDRESS_ERROR.en)),
    contents: z.string().trim().min(2).max(120), weight: z.string().min(1).refine((v) => grams(v) >= 1 && grams(v) <= 1_500_000, both("اكتب الوزن بالكيلوجرام، مثل 1.5", "Enter kilograms, like 1.5")),
    cod: z.string().refine((v) => !v.trim() || parseMoney(v, cur) !== null, both("اكتب مبلغًا صحيحًا", "Enter a valid amount")).refine((v) => (parseMoney(v || "0", cur) ?? 0) <= country.codLimitMinor, both("المبلغ أعلى من حد التحصيل في بلدك", "That's above the cash limit for your country")),
    service: z.enum(SERVICES), vehicle: z.enum(VEHICLES), when: z.string(), reference: z.string().trim().max(60), notes: z.string().trim().max(400),
  }).refine((v) => v.service !== "scheduled" || (!!v.when && new Date(v.when).getTime() > Date.now()), { path: ["when"], message: both("اختر موعدًا قادمًا", "Choose a time in the future") }), [country, cur, sa]);
  const base = addresses.find((a) => a.isDefault) ?? addresses[0]!, blank = { recipientName: "", recipientPhone: "", cityId: "", addressLine: "", landmark: "", nationalAddress: "", contents: "", weight: "1", cod: "", service: "same_day" as const, vehicle: "bike" as const, when: "", reference: "", notes: "" };
  const f = useZodForm(schema, { pickupAddressId: base.id, ...blank }), v = f.watch(), pick = addresses.find((a) => a.id === v.pickupAddressId) ?? base, city = country.cities.find((c) => c.id === v.cityId), weightG = grams(v.weight), codMinor = parseMoney(v.cod || "0", cur) ?? 0;
  // Another city means intercity, unless the person already chose a service.
  useEffect(() => { if (!touched.current && v.cityId) f.setValue("service", v.cityId === pick.cityId ? "same_day" : "intercity"); }, [v.cityId, pick.cityId, f]);
  const ask = { pickupAddressId: pick.id, cityId: v.cityId, ...(pin ? { lat: pin[1], lng: pin[0] } : {}), service: v.service, vehicle: v.vehicle, weightG, codMinor }, [slow, setSlow] = useState(ask), sig = JSON.stringify(ask);
  useEffect(() => { const id = setTimeout(() => setSlow(JSON.parse(sig) as typeof ask), 250); return () => clearTimeout(id); }, [sig]);
  const quote = useQuery<Pick<Quote, "currency" | "priceMinor" | "lines"> & { distanceM: number }, ApiFail>({ queryKey: ["/quote-exact", slow], enabled: !!slow.cityId && slow.weightG > 0, placeholderData: keepPreviousData, queryFn: ({ signal }) => api("POST", "/orders/quote", { body: slow, signal }) });
  const save = useAct<OrderDTO, OrderInput>((body) => { const s = JSON.stringify(body); if (idem.current.sig !== s) idem.current = { sig: s, key: newKey() }; return api("POST", "/orders", { body, key: idem.current.key }); }, { refresh: REFRESH, onDone: (o) => { setDone(o); idem.current = { sig: "", key: "" }; scrollTo({ top: 0 }); }, onFail: (e) => applyFields(f, e, l, { codMinor: "cod" }) });
  const send = (confirm: boolean) => { confirming.current = confirm; return f.handleSubmit((x) => save.mutate({ pickupAddressId: x.pickupAddressId, service: x.service, vehicle: x.vehicle, recipientName: x.recipientName, recipientPhone: x.recipientPhone, cityId: x.cityId, addressLine: x.addressLine, landmark: x.landmark || undefined, nationalAddress: sa ? x.nationalAddress || undefined : undefined, ...(pin ? { lat: pin[1], lng: pin[0] } : {}), contents: x.contents, weightG: grams(x.weight), codMinor: parseMoney(x.cod || "0", cur) ?? 0, reference: x.reference || undefined, notes: x.notes || undefined, scheduledFor: x.service === "scheduled" ? new Date(x.when).toISOString() : undefined, confirm })); };
  if (done) return <Printed o={done} again={() => { setDone(null); setPin(null); setMap(false); touched.current = false; f.reset({ ...blank, pickupAddressId: v.pickupAddressId }); }} />;
  const price = quote.data && !quote.error ? quote.data : null, stale = quote.isFetching, busy = save.isPending;
  const confirmBtn = <Btn type="submit" kind="primary" size="md" busy={busy && save.variables?.confirm !== false} className="w-full">{price ? <>{t({ ar: "أكّد واطبع البوليصة", en: "Confirm and print" })}</> : t({ ar: "أكّد الشحنة", en: "Confirm order" })}</Btn>;
  return (
    <>
      <PageHead back={{ href: "/merchant/orders", label: t({ ar: "الشحنات", en: "Orders" }) }} title={t({ ar: "شحنة جديدة", en: "New order" })} />
      <form noValidate onSubmit={(e) => void send(true)(e)} className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:grid-cols-[minmax(0,1fr)_26rem]">
        <div className="space-y-6">
          <Panel title={t({ ar: "إلى من؟", en: "Who is it for?" })}><div className="grid gap-4 sm:grid-cols-2">
            <TextField form={f} name="recipientName" label={t({ ar: "اسم المستلم", en: "Recipient" })} autoFocus autoComplete="off" /><PhoneField form={f} name="recipientPhone" label={t({ ar: "الجوال", en: "Mobile" })} dial={country.dialCode} autoComplete="off" />
            <SelectField form={f} name="cityId" label={t({ ar: "المدينة", en: "City" })} placeholder={t({ ar: "اختر المدينة", en: "Choose a city" })} options={country.cities.map((c) => ({ value: c.id, label: cityName(c, l) }))} onChange={(e) => { setPin(null); void f.register("cityId").onChange(e); }} /><TextField form={f} name="landmark" label={t({ ar: "علامة مميزة", en: "Landmark" })} optional autoComplete="off" />
            <TextField className="sm:col-span-2" form={f} name="addressLine" label={t({ ar: "العنوان", en: "Address" })} placeholder={t({ ar: "الشارع، رقم المبنى، الدور، الشقة", en: "Street, building, floor, flat" })} autoComplete="off" />
            {sa && <TextField className="sm:col-span-2 sm:max-w-md" form={f} name="nationalAddress" ltr maxLength={12} placeholder="RHMA3184" label={t({ ar: "العنوان الوطني المختصر", en: "Short national address" })} hint={t({ ar: "4 أحرف و4 أرقام يجدها المستلم في تطبيق توكلنا أو سبل. إلزامي في السعودية.", en: "4 letters and 4 digits. The recipient finds it in the Tawakkalna or SPL app. Required in Saudi Arabia." })} autoComplete="off" />}
          </div><div className="mt-4"><div className="flex flex-wrap items-center gap-x-4 gap-y-2"><Btn icon="pin" aria-expanded={map} disabled={!city} onClick={() => setMap(!map)}>{pin ? t({ ar: "عدّل الدبوس", en: "Move the pin" }) : t({ ar: "ضع دبوسًا على الخريطة", en: "Drop a map pin" })}</Btn><span className="text-[.95rem] text-muted">{pin ? t({ ar: "السعر محسوب على موقع الدبوس.", en: "The price uses the pin." }) : t({ ar: "من دون دبوس نحسب المسافة إلى وسط المدينة.", en: "Without a pin we measure to the city centre." })}</span></div>
            <Fold open={map && !!city}>{city && <MapView label={t({ ar: "موقع التسليم", en: "Drop-off location" })} className="mt-3 h-72" center={[city.lng, city.lat]} zoom={11} fitKey={v.cityId} pickId="pin" onPick={setPin} markers={[...(pin ? [{ id: "pin", at: pin, role: "recipient" as const, label: v.recipientName || t({ ar: "المستلم", en: "Recipient" }) }] : []), ...(pick.cityId === city.id ? [{ id: "pick", at: [pick.lng, pick.lat] as LngLat, role: "merchant" as const, label: pick.label }] : [])]} />}</Fold></div></Panel>
          <Panel title={t({ ar: "ماذا نشحن؟", en: "What are we shipping?" })}><div className="grid gap-4 sm:grid-cols-2">
            <TextField form={f} name="contents" label={t({ ar: "المحتوى", en: "Contents" })} placeholder={t({ ar: "ملابس، كتب، عطور", en: "Clothes, books, perfume" })} autoComplete="off" list="contents" /><datalist id="contents">{(l === "en" ? ["Clothes", "Books", "Perfume", "Shoes", "Accessories", "Gifts"] : ["ملابس", "كتب", "عطور", "أحذية", "إكسسوارات", "هدايا"]).map((x) => <option key={x} value={x} />)}</datalist>
            <TextField form={f} name="weight" label={t({ ar: "الوزن", en: "Weight" })} inputMode="decimal" ltr after={t({ ar: "كجم", en: "kg" })} autoComplete="off" />
            <MoneyField form={f} name="cod" currency={cur} label={t({ ar: "نحصّل من المستلم", en: "Cash to collect" })} optional hint={t({ ar: "اتركه فارغًا إذا كان الطلب مدفوعًا.", en: "Leave empty if it's already paid." })} /><TextField form={f} name="reference" label={t({ ar: "رقم الطلب عندك", en: "Your order number" })} optional ltr autoComplete="off" />
          </div></Panel>
          <Panel title={t({ ar: "كيف ومتى؟", en: "How and when?" })}><div className="space-y-5">
            <div onChange={() => { touched.current = true; }}><ChoiceField form={f} name="service" label={t({ ar: "الخدمة", en: "Service" })} options={(["same_day", "next_day", "scheduled", "intercity"] as const).map((s) => ({ value: s, label: t(SERVICE_LABELS[s]) }))} /></div>
            <Fold open={v.service === "scheduled"}><TextField form={f} name="when" type="datetime-local" className="max-w-sm" label={t({ ar: "موعد الاستلام", en: "Pickup time" })} /></Fold>
            <ChoiceField form={f} name="vehicle" label={t({ ar: "المركبة", en: "Vehicle" })} options={VEHICLES.map((x) => ({ value: x, icon: VEHICLE_LABELS[x].icon, label: t(VEHICLE_LABELS[x]), note: { bike: t({ ar: "حتى 25 كجم", en: "Up to 25 kg" }), car: t({ ar: "حتى 150 كجم", en: "Up to 150 kg" }), van: t({ ar: "حتى 800 كجم", en: "Up to 800 kg" }) }[x] }))} />
            {addresses.length > 1 && <SelectField form={f} name="pickupAddressId" label={t({ ar: "نستلم من", en: "Collect from" })} options={addresses.map((a) => ({ value: a.id, label: `${a.label}${l === "en" ? ", " : "، "}${a.line}` }))} />}
            <div><Btn kind="quiet" icon={extra ? "minus" : "plus"} aria-expanded={extra} onClick={() => setExtra(!extra)} className="-ms-3">{t({ ar: "ملاحظة للسائق", en: "Note for the driver" })}</Btn><Fold open={extra}><TextField form={f} name="notes" label={t({ ar: "الملاحظة", en: "Note" })} optional placeholder={t({ ar: "مثل: اتصل قبل الوصول", en: "For example: call before you arrive" })} /></Fold></div>
          </div></Panel>
          {save.error && !Object.keys(save.error.fields).length && <Note tone="bad">{errText(save.error, l)}</Note>}
        </div>
        <aside className="lg:sticky lg:top-4">
          <div aria-hidden="true" className="hidden justify-center overflow-hidden bg-sunk px-4 pt-5 lg:flex"><div className="h-[19rem] overflow-hidden"><Waybill live className="wb-prev shadow-lg" o={{ merchantName: me.merchant!.name, pickupLine: pick.line, pickupPhone: pick.phone, recipientName: v.recipientName, recipientPhone: normalizePhone(v.recipientPhone, country.code) ?? v.recipientPhone, cityAr: city?.nameAr, cityEn: city?.nameEn, addressLine: v.addressLine, landmark: v.landmark, nationalAddress: v.nationalAddress.toUpperCase(), contents: v.contents, weightG, reference: v.reference, notes: v.notes, service: v.service, currency: cur, codMinor }} /></div></div>
          <div className="bg-surface p-5"><div aria-live="polite"><div className="flex items-baseline justify-between gap-3"><span className="font-medium">{t({ ar: "سعر الشحن", en: "Shipping price" })}</span><span className={`font-display text-[1.9rem] font-extrabold leading-normal transition-opacity ${stale ? "opacity-50" : ""}`}>{price ? <motion.span key={price.priceMinor} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ duration: 0.2 }} className="inline-block"><Money minor={price.priceMinor} currency={price.currency} /></motion.span> : "—"}</span></div>
            {quote.error ? <p className="mt-2 font-medium text-bad">{errText(quote.error, l)}</p> : price ? <Rows className="mt-3 text-[.96rem]" rows={[...price.lines.map((x) => ({ k: t(PRICE_LINES[x.key]!), v: <Money minor={x.minor} currency={price.currency} /> })), { k: t({ ar: "مسافة الطريق", en: "Road distance" }), v: km(price.distanceM, l) }, codMinor > 0 && { k: t({ ar: "يصلك بعد خصم الشحن", en: "You receive after shipping" }), v: <Money minor={codMinor - price.priceMinor} currency={price.currency} />, strong: true }]} /> : <p className="mt-1 text-muted">{t({ ar: "اختر المدينة ليظهر السعر.", en: "Choose a city to see the price." })}</p>}</div>
            <div className="mt-5 hidden space-y-2 lg:block">{confirmBtn}<Btn kind="quiet" className="w-full" busy={busy && save.variables?.confirm === false} onClick={() => void send(false)()}>{t({ ar: "احفظها مسودة", en: "Save as draft" })}</Btn></div>
            <Btn kind="quiet" className="mt-2 w-full lg:hidden" busy={busy && save.variables?.confirm === false} onClick={() => void send(false)()}>{t({ ar: "احفظها مسودة", en: "Save as draft" })}</Btn></div>
        </aside>
        <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-4 border-t border-line bg-surface px-4 py-2.5 md:bottom-0 md:start-[76px] lg:hidden"><span className="shrink-0 font-display text-xl font-extrabold">{price ? <Money minor={price.priceMinor} currency={price.currency} /> : "—"}</span>{confirmBtn}</div>
        <div aria-hidden="true" className="h-14 lg:hidden" />
      </form>
    </>
  );
}
/** The order is real now: its waybill feeds out of the slot. */
function Printed({ o, again }: { o: OrderDTO; again: () => void }) {
  const { t, l } = useL(), codes = useQuery({ queryKey: ["codes", o.code], queryFn: () => waybillCodes(o.code), staleTime: Infinity }), h = useRef<HTMLHeadingElement>(null), draft = o.status === "draft"; useEffect(() => { h.current?.focus(); }, []);
  return (
    <div className="grid items-start gap-8 pt-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:gap-14">
      <div><h1 ref={h} tabIndex={-1} className="display text-[2.2rem] outline-none md:text-[3rem]">{draft ? t({ ar: "حُفظت المسودة.", en: "Draft saved." }) : t({ ar: "جاهزة للاستلام.", en: "Ready for pickup." })}</h1><p className="mt-3 max-w-md text-[1.08rem] text-muted">{draft ? t({ ar: "لن نبحث عن سائق حتى تؤكدها.", en: "We won't look for a driver until you confirm it." }) : t({ ar: "ألصق البوليصة على الطرد. بدأنا البحث عن أقرب سائق مناسب، وسنخبرك عند الاستلام.", en: "Stick the waybill on the parcel. We're already looking for the nearest suitable driver and we'll tell you when it's collected." })}</p>
        <Rows className="mt-6 max-w-md" rows={[{ k: t({ ar: "كود التتبع", en: "Tracking code" }), v: <Code className="text-[1.35em]">{group(o.code)}</Code> }, { k: t({ ar: "المستلم", en: "Recipient" }), v: o.recipientName }, { k: t({ ar: "سعر الشحن", en: "Shipping" }), v: <Money minor={o.priceMinor} currency={o.currency} />, strong: true }]} />
        <div className="mt-7 flex flex-wrap gap-3">{!draft && <Btn kind="primary" size="md" icon="print" onClick={() => openPrint(l, [o.code])}>{t({ ar: "اطبع البوليصة", en: "Print waybill" })}</Btn>}<Btn size="md" icon="plus" onClick={again}>{t({ ar: "شحنة أخرى", en: "Another order" })}</Btn><Btn size="md" kind="quiet" href={hrefOf(o)}>{t({ ar: "افتح الشحنة", en: "Open order" })}</Btn></div></div>
      <div className="mx-auto w-fit max-w-full"><div aria-hidden="true" className="relative z-10 h-4 rounded-sheet bg-ink" /><div className="overflow-hidden px-4 pb-8"><div className="motion:animate-[p-feed_1.5s_cubic-bezier(.3,.6,.3,1)_.1s_both]"><Waybill o={o} codes={codes.data} className="wb-full shadow-xl" /></div></div></div>
    </div>
  );
}
