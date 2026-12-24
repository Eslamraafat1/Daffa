"use client";
import { useMemo, useState } from "react";
import { z } from "zod";
import { normalizePhone } from "@/contract";
import { api, errText, useAct, useApi, type Address, type Country } from "@/lib/api";
import { applyFields, both, Btn, CheckField, Confirm, Drawer, Empty, Fold, Load, Ltr, MapView, Mark, Note, PageHead, Panel, phone, PhoneField, SelectField, TextField, toast, useL, useMe, useZodForm, type LngLat } from "../portal";

export function useStoreCountry() { const me = useMe(), q = useApi<Country[]>("/countries", undefined, { staleTime: Infinity }); return q.data?.find((c) => c.code === me.merchant!.country); }
export const cityName = (c: { nameAr: string; nameEn: string } | undefined, l: string) => (c ? (l === "en" ? c.nameEn : c.nameAr) : "");

/** Used in the drawer here and inline when somebody ships before saving any address. */
export function AddressForm({ value, country, onDone, submit }: { value?: Address; country: Country; onDone: (a: Address) => void; submit?: string }) {
  const { t, l } = useL(), me = useMe(), [pin, setPin] = useState<LngLat | null>(value ? [value.lng, value.lat] : null), [map, setMap] = useState(false);
  const schema = useMemo(() => z.object({ label: z.string().trim().min(2).max(60), contactName: z.string().trim().min(2).max(80), phone: z.string().trim().min(1).refine((v) => !!normalizePhone(v, country.code), both("رقم الجوال غير صحيح", "That mobile number isn't valid")), cityId: z.string().min(1), line: z.string().trim().min(4).max(240), isDefault: z.boolean() }), [country.code]);
  const f = useZodForm(schema, { label: value?.label ?? "", contactName: value?.contactName ?? me.name, phone: value?.phone ?? me.phone ?? "", cityId: value?.cityId ?? "", line: value?.line ?? "", isDefault: value?.isDefault ?? false }), city = country.cities.find((c) => c.id === f.watch("cityId"));
  const save = useAct<Address, z.output<typeof schema>>((v) => api(value ? "PUT" : "POST", value ? `/addresses/${value.id}` : "/addresses", { body: { ...v, ...(pin && (!value || v.cityId === value.cityId || map) ? { lat: pin[1], lng: pin[0] } : {}) } }), { refresh: ["/addresses"], onDone, onFail: (e) => applyFields(f, e, l) });
  const center: LngLat | undefined = city ? [city.lng, city.lat] : undefined;
  return (
    <form noValidate onSubmit={(e) => { e.stopPropagation(); void f.handleSubmit((v) => save.mutate(v))(e); }} className="space-y-4">
      <TextField form={f} name="label" label={t({ ar: "اسم العنوان", en: "Name this address" })} placeholder={t({ ar: "المخزن", en: "Warehouse" })} />
      <div className="grid gap-4 sm:grid-cols-2"><SelectField form={f} name="cityId" label={t({ ar: "المدينة", en: "City" })} placeholder={t({ ar: "اختر المدينة", en: "Choose a city" })} options={country.cities.map((c) => ({ value: c.id, label: cityName(c, l) }))} /><TextField form={f} name="contactName" label={t({ ar: "من يسلّم الطرود؟", en: "Who hands over parcels?" })} autoComplete="name" /></div>
      <TextField form={f} name="line" label={t({ ar: "العنوان بالتفصيل", en: "Full address" })} placeholder={t({ ar: "الشارع، رقم المبنى، الدور", en: "Street, building, floor" })} autoComplete="street-address" />
      <PhoneField form={f} name="phone" label={t({ ar: "جوال المسؤول", en: "Their mobile" })} dial={country.dialCode} />
      <div><Btn icon="pin" aria-expanded={map} onClick={() => setMap(!map)}>{pin ? t({ ar: "عدّل الموقع على الخريطة", en: "Move the map pin" }) : t({ ar: "حدّد الموقع على الخريطة", en: "Set a map pin" })}</Btn><Fold open={map}>{center || pin ? <MapView label={t({ ar: "موقع الاستلام", en: "Pickup location" })} center={center} zoom={12} fitKey={f.watch("cityId")} markers={pin ? [{ id: "pin", at: pin, role: "merchant", label: t({ ar: "عنوان الاستلام", en: "Pickup" }) }] : []} pickId="pin" onPick={setPin} className="mt-3 h-64" /> : <p className="mt-3 text-muted">{t({ ar: "اختر المدينة أولًا.", en: "Choose the city first." })}</p>}</Fold></div>
      <CheckField form={f} name="isDefault" label={t({ ar: "استخدمه تلقائيًا في الشحنات الجديدة", en: "Use it by default for new orders" })} />
      {save.error && !Object.keys(save.error.fields).length && <Note tone="bad">{errText(save.error, l)}</Note>}
      <Btn type="submit" kind="primary" size="md" busy={save.isPending}>{submit ?? t({ ar: "احفظ العنوان", en: "Save address" })}</Btn>
    </form>
  );
}
export function Addresses() {
  const { t, l } = useL(), q = useApi<Address[]>("/addresses"), country = useStoreCountry(), [edit, setEdit] = useState<Address | "new" | null>(null), [del, setDel] = useState<Address | null>(null), [sel, setSel] = useState<string | null>(null);
  const remove = useAct((id: string) => api("DELETE", `/addresses/${id}`), { refresh: ["/addresses"], onDone: () => { setDel(null); toast(t({ ar: "حُذف العنوان", en: "Address removed" })); } });
  const add = <Btn kind="primary" icon="plus" onClick={() => setEdit("new")} disabled={!country}>{t({ ar: "أضف عنوانًا", en: "Add an address" })}</Btn>;
  return (
    <>
      <PageHead title={t({ ar: "عناوين الاستلام", en: "Pickup addresses" })} lead={t({ ar: "من هنا يستلم السائق طرودك.", en: "Where drivers collect your parcels." })} actions={add} />
      <Panel flush><Load q={q}>{(list) => !list.length ? <Empty icon="pin" title={t({ ar: "أضف أول عنوان استلام", en: "Add your first pickup address" })} body={t({ ar: "المخزن أو المحل أو البيت. يمكنك إضافة أكثر من عنوان.", en: "A warehouse, a shop or your home. Add as many as you need." })} action={add} /> : (
        <div className="grid lg:grid-cols-2"><ul className="lg:order-1">{list.map((a) => <li key={a.id} className={`border-b border-line px-5 py-4 ${sel === a.id ? "bg-sunk" : ""}`} onPointerEnter={() => setSel(a.id)}><div className="flex items-start gap-3"><div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-x-4"><h2 className="font-display text-lg font-bold leading-relaxed">{a.label}</h2>{a.isDefault && <Mark tone="move">{t({ ar: "التلقائي", en: "Default" })}</Mark>}</div><p><bdi>{a.line}</bdi>{l === "en" ? ", " : "، "}{cityName(country?.cities.find((c) => c.id === a.cityId), l)}</p><p className="text-muted">{a.contactName} · <Ltr>{phone(a.phone)}</Ltr></p></div></div><div className="-ms-3 mt-1.5 flex gap-1"><Btn kind="quiet" icon="edit" onClick={() => setEdit(a)}>{t({ ar: "عدّل", en: "Edit" })}</Btn><Btn kind="quiet" icon="trash" onClick={() => setDel(a)}>{t({ ar: "احذف", en: "Remove" })}</Btn></div></li>)}</ul>
          <MapView label={t({ ar: "خريطة عناوين الاستلام", en: "Map of pickup addresses" })} markers={list.map((a) => ({ id: a.id, at: [a.lng, a.lat], role: "merchant", label: a.label, tag: a.label, dim: !!sel && sel !== a.id }))} onMarker={setSel} className="h-72 lg:h-auto lg:min-h-[28rem]" /></div>)}</Load></Panel>
      <Drawer open={!!edit && !!country} onClose={() => setEdit(null)} title={edit === "new" ? t({ ar: "عنوان استلام جديد", en: "New pickup address" }) : t({ ar: "تعديل العنوان", en: "Edit address" })}><div className="p-5">{country && edit && <AddressForm value={edit === "new" ? undefined : edit} country={country} onDone={() => { setEdit(null); toast(t({ ar: "حُفظ العنوان", en: "Address saved" })); }} />}</div></Drawer>
      <Confirm open={!!del} onClose={() => setDel(null)} onYes={() => del && remove.mutate(del.id)} busy={remove.isPending} bad title={t({ ar: `حذف «${del?.label ?? ""}»؟`, en: `Remove “${del?.label ?? ""}”?` })} body={t({ ar: "لن يظهر في الشحنات الجديدة. الشحنات السابقة تبقى كما هي.", en: "It won't show for new orders. Past orders keep it." })} yes={t({ ar: "احذف العنوان", en: "Remove address" })} />
    </>
  );
}
