"use client";
import { useId, useMemo, type ComponentProps, type ReactNode } from "react";
import { Controller, useForm, type DefaultValues, type FieldPath, type FieldValues, type Resolver, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { CURRENCIES, type Currency } from "@/contract";
import { ApiFail, fieldText } from "@/lib/api";
import { cn, type L } from "@/lib/cn";
import { Icon, type IconName } from "../ui/icons";
import { useL } from "./provider";

type Issue = { code?: string; origin?: string; minimum?: number | bigint; maximum?: number | bigint; input?: unknown; format?: string; message?: string };
/** Zod's own English messages never reach a person: each issue becomes a short sentence in the page language. */
export function issueText(i: Issue, l: string): string {
  const say = (ar: string, en: string) => (l === "en" ? en : ar), blank = i.input === undefined || i.input === null || i.input === "" || i.input === false;
  if (blank) return say("هذا الحقل مطلوب", "This is required");
  if (i.code === "too_small") return i.origin === "string" ? (String(i.input).trim() ? say(`اكتب ${i.minimum} أحرف على الأقل`, `Use at least ${i.minimum} characters`) : say("هذا الحقل مطلوب", "This is required")) : say(`أقل قيمة ${i.minimum}`, `The minimum is ${i.minimum}`);
  if (i.code === "too_big") return i.origin === "string" ? say(`الحد الأقصى ${i.maximum} حرفًا`, `Keep it under ${i.maximum} characters`) : say(`أعلى قيمة ${i.maximum}`, `The maximum is ${i.maximum}`);
  if (i.code === "invalid_format" && i.format === "email") return say("البريد غير مكتمل، مثل name@store.com", "That email looks incomplete, like name@store.com");
  if (i.code === "invalid_format" && i.format === "url") return say("اكتب رابطًا كاملًا يبدأ بـ https://", "Enter a full link starting with https://");
  return say("القيمة غير صحيحة", "This isn't valid");
}
/** React Hook Form with a Zod schema. Custom `refine` messages may be `{ar,en}` JSON made with `both()`. */
export function useZodForm<S extends z.ZodType<FieldValues, FieldValues>>(schema: S, defaultValues: DefaultValues<z.input<S>>) {
  const { l } = useL();
  const resolver = useMemo(() => zodResolver(schema as never, { error: (i: Issue) => issueText(i, l) } as never) as unknown as Resolver<z.input<S>, unknown, z.output<S>>, [schema, l]);
  return useForm<z.input<S>, unknown, z.output<S>>({ resolver, defaultValues, mode: "onTouched", shouldFocusError: true });
}
export const both = (ar: string, en: string) => JSON.stringify({ ar, en });
const read = (m: string | undefined, l: string) => { if (m?.startsWith('{"ar"')) { const x = JSON.parse(m) as L; return l === "en" ? x.en : x.ar; } return m; };
/** Puts the server's field errors under the right inputs. `map` renames API fields to form fields. Returns false when none matched. */
export function applyFields<T extends FieldValues>(form: Pick<UseFormReturn<T, unknown, never>, "setError" | "getValues">, e: unknown, l: string, map: Record<string, string> = {}): boolean {
  if (!(e instanceof ApiFail)) return false; let hit = false;
  for (const [k, code] of Object.entries(e.fields)) { const name = map[k] ?? k; if (name in form.getValues()) { form.setError(name as FieldPath<T>, { type: "server", message: fieldText(code, l) }, { shouldFocus: !hit }); hit = true; } }
  return hit;
}

type F<T extends FieldValues> = UseFormReturn<T, unknown, never> | UseFormReturn<T, unknown, any>; // eslint-disable-line @typescript-eslint/no-explicit-any -- output type is irrelevant to an input
type Base<T extends FieldValues> = { form: F<T>; name: FieldPath<T>; label: ReactNode; hint?: ReactNode; optional?: boolean; className?: string };
/** Label, control, hint and error wired together for assistive tech. */
export function Field({ label, hint, error, optional, className, children, group }: { label: ReactNode; hint?: ReactNode; error?: string; optional?: boolean; className?: string; group?: boolean; children: (p: { id: string; "aria-invalid": boolean; "aria-describedby": string | undefined }) => ReactNode }) {
  const id = useId(), { l, t } = useL(), msg = read(error, l), W = group ? "fieldset" : "div", T = group ? "legend" : "label";
  return <W className={cn("min-w-0", className)}><T {...(group ? {} : { htmlFor: id })} className="mb-1.5 block font-medium">{label}{optional && <span className="ms-2 text-[.9rem] font-normal text-muted">{t({ ar: "اختياري", en: "Optional" })}</span>}</T>{children({ id, "aria-invalid": !!msg, "aria-describedby": msg ? `${id}-e` : hint ? `${id}-h` : undefined })}{msg ? <p id={`${id}-e`} role="alert" className="mt-1.5 flex items-start gap-1.5 text-[.95rem] font-medium text-bad"><Icon name="alert" className="mt-[.3em] size-4" />{msg}</p> : hint ? <p id={`${id}-h`} className="mt-1.5 text-[.95rem] text-muted">{hint}</p> : null}</W>;
}
const errOf = <T extends FieldValues>(form: F<T>, name: string) => form.getFieldState(name as FieldPath<T>, form.formState).error?.message;
export function TextField<T extends FieldValues>({ form, name, label, hint, optional, className, ltr, after, ...p }: Base<T> & { ltr?: boolean; after?: ReactNode } & Omit<ComponentProps<"input">, "form" | "name">) {
  const { rtl } = useL();
  return <Field label={label} hint={hint} optional={optional} className={className} error={errOf(form, name)}>{(a) => { const pad = after ? (ltr ? (rtl ? "pl-20!" : "pr-20!") : "pe-20!") : "", el = <input {...a} {...form.register(name)} dir={ltr ? "ltr" : undefined} {...p} className={cn("field", ltr && "text-start rtl:text-right", pad)} />; return <div className="relative">{el}{after && <span className="absolute inset-y-0 end-3 flex items-center text-muted">{after}</span>}</div>; }}</Field>; // always the same shape: a changing one would rebuild the input and lose what is being typed
}
export function AreaField<T extends FieldValues>({ form, name, label, hint, optional, className, ...p }: Base<T> & Omit<ComponentProps<"textarea">, "form" | "name">) { return <Field label={label} hint={hint} optional={optional} className={className} error={errOf(form, name)}>{(a) => <textarea rows={3} {...a} {...form.register(name)} {...p} className="field resize-y" />}</Field>; }
export function SelectField<T extends FieldValues>({ form, name, label, hint, optional, className, options, placeholder, ...p }: Base<T> & { options: { value: string; label: string }[]; placeholder?: string } & Omit<ComponentProps<"select">, "form" | "name">) { return <Field label={label} hint={hint} optional={optional} className={className} error={errOf(form, name)}>{(a) => <select key={options.length ? "ready" : "empty"} {...a} {...form.register(name)} {...p} className="field">{placeholder && <option value="">{placeholder}</option>}{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>}</Field>; }
/** Amount typed by a person in major units. The value stays a string: turn it into minor units with parseMoney. */
export function MoneyField<T extends FieldValues>({ currency, ...p }: Base<T> & { currency: Currency } & Omit<ComponentProps<"input">, "form" | "name">) { const { l } = useL(); return <TextField {...p} inputMode="decimal" autoComplete="off" ltr after={CURRENCIES[currency][l === "en" ? "en" : "ar"]} />; }
export function PhoneField<T extends FieldValues>({ dial, ...p }: Base<T> & { dial?: string } & Omit<ComponentProps<"input">, "form" | "name">) { return <TextField type="tel" inputMode="tel" autoComplete="tel" ltr after={dial && !String((p.form as UseFormReturn).watch(p.name) ?? "").startsWith("+") ? <bdi dir="ltr">+{dial}</bdi> : undefined} {...p} />; }
/** A short list of exclusive choices, all visible. Native radios, so arrows and screen readers just work. */
export function ChoiceField<T extends FieldValues>({ form, name, label, hint, options, className }: Base<T> & { options: { value: string; label: ReactNode; note?: ReactNode; icon?: IconName }[] }) {
  return <Field group label={label} hint={hint} className={className} error={errOf(form, name)}>{() => <div className="flex flex-wrap gap-2">{options.map((o) => <label key={o.value} className="group relative flex min-h-12 cursor-pointer items-center gap-2.5 rounded-sheet bg-surface px-4 py-2 shadow-[inset_0_0_0_1.5px_var(--line)] hover:shadow-[inset_0_0_0_1.5px_var(--ink)] has-checked:bg-ink has-checked:text-bg has-checked:shadow-none has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-carbon"><input type="radio" value={o.value} {...form.register(name)} className="absolute inset-0 cursor-pointer appearance-none opacity-0" />{o.icon && <Icon name={o.icon} />}<span className="font-medium">{o.label}{o.note && <span className="block text-[.88rem] font-normal opacity-75">{o.note}</span>}</span></label>)}</div>}</Field>;
}
export function CheckField<T extends FieldValues>({ form, name, label, className }: Omit<Base<T>, "hint" | "optional">) {
  const id = useId(), { l } = useL(), e = read(errOf(form, name), l);
  return <div className={className}><Controller control={form.control as never} name={name as never} render={({ field }) => <label className="flex min-h-11 cursor-pointer items-start gap-3 py-1.5"><input type="checkbox" className="ck mt-1" checked={!!field.value} onChange={(x) => (field.onChange as (v: boolean) => void)(x.target.checked)} onBlur={field.onBlur} ref={field.ref} aria-invalid={!!e} aria-describedby={e ? id : undefined} /><span>{label}</span></label>} />{e && <p id={id} role="alert" className="text-[.95rem] font-medium text-bad">{e}</p>}</div>;
}
