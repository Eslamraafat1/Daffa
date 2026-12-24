"use client";
import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { normalizeIban, normalizePhone, type PayoutMethodDTO } from "@/contract";
import { api, errText, useAct, useApi } from "@/lib/api";
import { applyFields, both, Btn, ChoiceField, Load, Ltr, Note, Panel, phone, PhoneField, Rows, TextField, toast, useL, useMe, useZodForm } from "../portal";
import { useStoreCountry } from "./addresses";

const spaced = (iban: string) => iban.replace(/(.{4})(?=.)/g, "$1 ");
export const usePayoutMethod = () => useApi<PayoutMethodDTO>("/me/payout-method");
export function Payout() { const { t } = useL(), q = usePayoutMethod(); return <Panel id="payout" title={t({ ar: "أين نحوّل مستحقاتك؟", en: "Where we send your payouts" })}><Load q={q} rows={3}>{(d) => <View d={d} />}</Load></Panel>; }
function View({ d }: { d: PayoutMethodDTO }) {
  const { t } = useL(), [edit, setEdit] = useState(false), m = d.method;
  if (d.canEdit && (edit || !m)) return <Form d={d} onDone={() => setEdit(false)} />;
  if (!m) return <p className="text-muted">{t({ ar: "لم يضف صاحب المتجر حسابًا بعد.", en: "The store owner hasn't added an account yet." })}</p>;
  return <><Rows rows={[{ k: t({ ar: "صاحب الحساب", en: "Account holder" }), v: m.holderName }, m.bankName ? { k: m.kind === "bank" ? t({ ar: "البنك", en: "Bank" }) : t({ ar: "المحفظة", en: "Wallet" }), v: m.bankName } : null, m.kind === "bank" ? { k: "IBAN", v: <Ltr className="break-all">{d.masked ? m.iban : spaced(m.iban)}</Ltr> } : { k: t({ ar: "رقم الجوال", en: "Mobile number" }), v: <Ltr>{d.masked ? m.phone : phone(m.phone)}</Ltr> }]} />{d.canEdit && <Btn className="mt-4" icon="edit" onClick={() => setEdit(true)}>{t({ ar: "غيّر الحساب", en: "Change account" })}</Btn>}</>;
}
function Form({ d, onDone }: { d: PayoutMethodDTO; onDone: () => void }) {
  const { t, l } = useL(), client = useQueryClient(), code = useMe().merchant!.country, country = useStoreCountry(), m = d.method;
  const schema = useMemo(() => z.object({ kind: z.enum(["bank", "wallet"]), holderName: z.string().trim().min(2).max(80), bankName: z.string().trim().max(60), iban: z.string().trim(), phone: z.string().trim() })
    .refine((v) => v.kind === "wallet" || v.bankName.length > 1, { path: ["bankName"], message: both("اكتب اسم البنك", "Enter the bank's name") })
    .refine((v) => v.kind === "wallet" || !!normalizeIban(v.iban), { path: ["iban"], message: both("هذا الرقم غير صحيح. انسخه من تطبيق البنك كما هو.", "This IBAN isn't right. Copy it exactly from your bank's app.") })
    .refine((v) => v.kind === "bank" || !!normalizePhone(v.phone, code), { path: ["phone"], message: both("رقم الجوال غير صحيح", "That mobile number isn't valid") }), [code]);
  const f = useZodForm(schema, { kind: m?.kind ?? "bank", holderName: m?.holderName ?? "", bankName: m?.bankName ?? "", iban: m?.kind === "bank" ? spaced(m.iban) : "", phone: m?.kind === "wallet" ? m.phone : "" }), kind = f.watch("kind");
  // A bank's name is not a wallet's name: do not carry it across.
  useEffect(() => { if (m) f.setValue("bankName", m.kind === kind ? (m.bankName ?? "") : ""); }, [kind]); // eslint-disable-line react-hooks/exhaustive-deps
  const save = useAct<PayoutMethodDTO, z.output<typeof schema>>((v) => api("PUT", "/me/payout-method", { body: v.kind === "bank" ? { kind: "bank", holderName: v.holderName, bankName: v.bankName, iban: v.iban } : { kind: "wallet", holderName: v.holderName, bankName: v.bankName || undefined, phone: v.phone } }), { onDone: (r) => { client.setQueryData(["/me/payout-method", {}], r); toast(t({ ar: "حُفظ حساب التحويل", en: "Payout account saved" })); onDone(); }, onFail: (e) => applyFields(f, e, l) });
  return <form noValidate className="space-y-4" onSubmit={(e) => void f.handleSubmit((v) => save.mutate(v))(e)}><ChoiceField form={f} name="kind" label={t({ ar: "نوع الحساب", en: "Account type" })} options={[{ value: "bank", label: t({ ar: "حساب بنكي", en: "Bank account" }), icon: "cash" }, { value: "wallet", label: t({ ar: "محفظة على الجوال", en: "Mobile wallet" }), icon: "phone" }]} />
    <TextField form={f} name="holderName" label={t({ ar: "اسم صاحب الحساب", en: "Account holder's name" })} hint={t({ ar: "كما هو مسجّل في البنك أو المحفظة.", en: "Exactly as the bank or wallet has it." })} autoComplete="off" /><TextField form={f} name="bankName" optional={kind === "wallet"} label={kind === "bank" ? t({ ar: "اسم البنك", en: "Bank name" }) : t({ ar: "اسم المحفظة", en: "Wallet name" })} autoComplete="off" />
    {kind === "bank" ? <TextField form={f} name="iban" ltr label={t({ ar: "رقم الآيبان IBAN", en: "IBAN" })} autoComplete="off" spellCheck={false} /> : <PhoneField form={f} name="phone" label={t({ ar: "رقم الجوال", en: "Mobile number" })} dial={country?.dialCode} />}
    {save.error && !Object.keys(save.error.fields).length && <Note tone="bad">{errText(save.error, l)}</Note>}<div className="flex flex-wrap gap-2"><Btn type="submit" kind="primary" busy={save.isPending}>{t({ ar: "احفظ الحساب", en: "Save account" })}</Btn>{m && <Btn kind="quiet" onClick={onDone}>{t({ ar: "تراجع", en: "Go back" })}</Btn>}</div></form>;
}
