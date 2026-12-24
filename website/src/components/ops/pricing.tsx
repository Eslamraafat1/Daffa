"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { CURRENCIES, minorToDecimal, parseMoney, toLatinDigits } from "@/contract/money";
import { SERVICES, VEHICLES, type PricingRuleInput } from "@/contract";
import { api, useAct, useApi } from "@/lib/api";
import { cn, type L } from "@/lib/cn";
import { Ago, Btn, Confirm, Empty, Icon, Load, Money, num, PageHead, Panel, SERVICE_LABELS, toast, useFilters, useL, VEHICLE_LABELS } from "../portal";
import { bpsPct, COUNTRIES, CountryTabs } from "./common";
import type { MarginSum, OpsCountry, Preview, Pricing, Rule } from "./types";

type Kind = "money" | "km" | "kg" | "pct";
const FIELDS: { title: L; who: "carbon" | "yellow"; note: L; rows: { k: keyof PricingRuleInput; label: L; kind: Kind }[] }[] = [
  { title: { ar: "ما يدفعه التاجر", en: "What the merchant pays" }, who: "carbon", note: { ar: "قبل الضريبة", en: "Before tax" }, rows: [{ k: "baseMinor", label: { ar: "أساس السعر", en: "Base price" }, kind: "money" }, { k: "includedKm", label: { ar: "يشمل من المسافة", en: "Distance included" }, kind: "km" }, { k: "perKmMinor", label: { ar: "لكل كم بعدها", en: "Each km after" }, kind: "money" }, { k: "includedKg", label: { ar: "يشمل من الوزن", en: "Weight included" }, kind: "kg" }, { k: "perKgMinor", label: { ar: "لكل كجم بعده", en: "Each kg after" }, kind: "money" }, { k: "tierStepBps", label: { ar: "زيادة كل درجة منطقة", en: "Added per zone tier" }, kind: "pct" }, { k: "codFeeBps", label: { ar: "رسوم التحصيل", en: "Cash handling" }, kind: "pct" }, { k: "codFeeMinMinor", label: { ar: "وأقلها", en: "At least" }, kind: "money" }] },
  { title: { ar: "ما يأخذه السائق", en: "What the driver earns" }, who: "yellow", note: { ar: "عن كل شحنة", en: "Per parcel" }, rows: [{ k: "driverBaseMinor", label: { ar: "أساس الأجر", en: "Base pay" }, kind: "money" }, { k: "driverPerKmMinor", label: { ar: "لكل كم إضافي", en: "Each extra km" }, kind: "money" }, { k: "driverPerKgMinor", label: { ar: "لكل كجم إضافي", en: "Each extra kg" }, kind: "money" }, { k: "driverCodMinor", label: { ar: "عن تحصيل النقد", en: "For collecting cash" }, kind: "money" }] },
];
const KEYS = FIELDS.flatMap((g) => g.rows), MAX: Partial<Record<keyof PricingRuleInput, number>> = { tierStepBps: 10_000, codFeeBps: 2_000, includedKm: 500, includedKg: 500 };
type Draft = Record<keyof PricingRuleInput, string>;
const draftOf = (r: Rule, c: OpsCountry) => Object.fromEntries(KEYS.map(({ k, kind }) => [k, kind === "money" ? minorToDecimal(r[k], c.currency) : kind === "pct" ? String(r[k] / 100) : String(r[k])])) as Draft;
function read(k: keyof PricingRuleInput, kind: Kind, v: string, c: OpsCountry): number | null {
  if (kind === "money") return parseMoney(v, c.currency);
  const n = Number(toLatinDigits(v).trim() || NaN), x = kind === "pct" ? Math.round(n * 100) : n; return Number.isInteger(x) && x >= 0 && x <= (MAX[k] ?? 1e9) ? x : null;
}

export function PricingPage() {
  const { t } = useL(), [f, setF] = useFilters(["c", "r"] as const), q = useApi<Pricing>("/ops/pricing"), c = COUNTRIES[f.c] ? f.c : "EG";
  return (
    <>
      <PageHead title={t({ ar: "الأسعار", en: "Pricing" })} lead={t({ ar: "غيّر قاعدة، وانظر أثرها على شحنات حقيقية قبل أن تحفظ. الشحنات القائمة لا يتغيّر سعرها.", en: "Change a rule and see what it does to real orders before you save. Existing orders keep their price." })} />
      <div className="mb-5"><CountryTabs value={c} onChange={(x) => setF({ c: x }, true)} /></div>
      <Load q={q}>{(d) => { const rules = d.rules.filter((r) => r.countryCode === c), country = d.countries.find((x) => x.code === c)!, rule = rules.find((r) => r.id === f.r) ?? rules[0];
        return !rule ? <Panel flush><Empty icon="tag" title={t({ ar: "لا قواعد أسعار لهذا البلد", en: "No pricing rules here" })} /></Panel> : <div className="grid grid-cols-[minmax(0,1fr)] gap-6"><Matrix rules={rules} chosen={rule.id} pick={(r) => setF({ c, r })} country={country} /><Editor key={`${rule.id}${rule.updatedAt}`} rule={rule} country={country} /></div>; }}</Load>
    </>
  );
}
/** Service by vehicle: the base price is enough to see the shape of the tariff. */
function Matrix({ rules, chosen, pick, country }: { rules: Rule[]; chosen: string; pick: (id: string) => void; country: OpsCountry }) {
  const { t } = useL(), vs = VEHICLES.filter((v) => rules.some((r) => r.vehicle === v)), ss = SERVICES.filter((s) => rules.some((r) => r.service === s));
  return <div className="overflow-x-auto bg-surface"><table className="w-full border-collapse"><caption className="sr-only">{t({ ar: "أساس السعر لكل خدمة ومركبة. اختر خلية لتعديلها.", en: "Base price by service and vehicle. Choose a cell to edit." })}</caption><thead><tr className="border-b-2 border-ink"><th scope="col" className="px-4 py-2.5 text-start font-semibold">{t({ ar: "أساس السعر", en: "Base price" })}</th>{vs.map((v) => <th key={v} scope="col" className="px-2 py-2.5 text-start font-medium"><span className="inline-flex items-center gap-2"><Icon name={VEHICLE_LABELS[v].icon} className="max-sm:hidden" />{t(VEHICLE_LABELS[v])}</span></th>)}</tr></thead>
    <tbody>{ss.map((s) => <tr key={s} className="border-b border-line last:border-0"><th scope="row" className="px-4 text-start font-medium">{t(SERVICE_LABELS[s])}</th>{vs.map((v) => { const r = rules.find((x) => x.service === s && x.vehicle === v); return <td key={v} className="p-1">{r ? <button type="button" aria-pressed={r.id === chosen} onClick={() => pick(r.id)} className={cn("min-h-11 w-full px-2 text-start", r.id === chosen ? "bg-ink text-bg" : "hover:bg-sunk")}><Money minor={r.baseMinor} currency={country.currency} /></button> : <span className="px-2 text-muted">—</span>}</td>; })}</tr>)}</tbody></table></div>;
}
function Editor({ rule, country }: { rule: Rule; country: OpsCountry }) {
  const { t, l } = useL(), init = useMemo(() => draftOf(rule, country), [rule, country]), [d, setD] = useState(init), [ask, setAsk] = useState(false);
  const values = useMemo(() => Object.fromEntries(KEYS.map(({ k, kind }) => [k, read(k, kind, d[k], country)])) as Record<keyof PricingRuleInput, number | null>, [d, country]), bad = KEYS.filter(({ k }) => values[k] === null), changed = KEYS.filter(({ k }) => values[k] !== rule[k]), body = bad.length ? null : (values as PricingRuleInput), sig = JSON.stringify(body);
  const [pv, setPv] = useState<Preview | null>(null), [failed, setFailed] = useState(false);
  useEffect(() => { if (sig === "null") return; let dead = false; const h = setTimeout(() => { api<Preview>("POST", `/ops/pricing/${rule.id}/preview`, { body: JSON.parse(sig) as PricingRuleInput }).then((r) => { if (!dead) { setPv(r); setFailed(false); } }, () => !dead && setFailed(true)); }, 350); return () => { dead = true; clearTimeout(h); }; }, [sig, rule.id]);
  const save = useAct<Rule, PricingRuleInput>((b) => api("PUT", `/ops/pricing/${rule.id}`, { body: b }), { refresh: ["/ops/pricing"], onDone: () => { setAsk(false); toast(t({ ar: "حُفظت القاعدة، وتسري على الشحنات الجديدة", en: "Saved. New orders use it from now on." })); } });
  const unit = (k: Kind) => (k === "money" ? CURRENCIES[country.currency][l === "en" ? "en" : "ar"] : k === "pct" ? "%" : k === "km" ? t({ ar: "كم", en: "km" }) : t({ ar: "كجم", en: "kg" })), show = (k: Kind, v: number): ReactNode => (k === "money" ? <Money minor={v} currency={country.currency} /> : <>{k === "pct" ? <bdi dir="ltr">{v / 100}%</bdi> : <>{num(v)} {unit(k)}</>}</>), under = pv && pv.after.marginBps < pv.minMarginBps;
  return (
    <form className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]" onSubmit={(e) => { e.preventDefault(); if (body && changed.length) setAsk(true); }}>
      <div className="grid content-start gap-6 md:grid-cols-2">{FIELDS.map((g) => <Panel key={g.who} title={t(g.title)} note={t(g.note)} copy={g.who}><div className="-my-2 divide-y divide-line">{g.rows.map(({ k, label, kind }) => { const wrong = values[k] === null, moved = !wrong && values[k] !== rule[k]; return <label key={k} className="grid min-h-14 grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-3 py-1.5"><span>{t(label)}{moved && <span className="block text-[.88rem] text-muted">{t({ ar: "كان", en: "Was" })} {show(kind, rule[k])}</span>}{wrong && <span className="block text-[.88rem] font-medium text-bad">{t({ ar: "قيمة غير صحيحة", en: "Not valid" })}</span>}</span><span className="relative"><input inputMode="decimal" autoComplete="off" dir="ltr" aria-invalid={wrong} value={d[k]} onChange={(e) => setD({ ...d, [k]: e.target.value })} className={cn("field field-sm w-full tabular-nums rtl:pl-12! rtl:text-right ltr:pr-12!", moved && "font-semibold")} /><span className="pointer-events-none absolute inset-y-0 end-2.5 flex items-center text-[.88rem] text-muted">{unit(kind)}</span></span></label>; })}</div></Panel>)}</div>
      <div className="min-w-0"><div className="lg:sticky lg:top-4"><Panel title={t({ ar: "قبل وبعد", en: "Before and after" })}>
        {failed ? <p className="text-bad">{t({ ar: "تعذّر الحساب. غيّر أي قيمة لإعادة المحاولة.", en: "Couldn't work it out. Change any value to try again." })}</p> : !pv ? <div className="skeleton h-40" /> : <>
          <p className="mb-4 text-[.95rem] text-muted">{pv.real ? t({ ar: `أعدنا تسعير آخر ${num(pv.sample)} شحنة ${SERVICE_LABELS[rule.service].ar} بهذه القاعدة.`, en: `We re-priced the last ${num(pv.sample)} ${SERVICE_LABELS[rule.service].en.toLowerCase()} orders with this rule.` }) : t({ ar: "لا شحنات سابقة بهذه الخدمة، فالحساب على خمس مسافات نموذجية بين 2 و25 كم.", en: "No past orders use this rule, so this uses five sample distances from 2 to 25 km." })}</p>
          <div aria-live="polite" className={cn("space-y-5", !body && "opacity-50")}><Bar label={t({ ar: "الآن", en: "Now" })} s={pv.before} max={Math.max(pv.before.revenueMinor, pv.after.revenueMinor)} p={pv} /><Bar label={t({ ar: "بعد التعديل", en: "After" })} s={pv.after} max={Math.max(pv.before.revenueMinor, pv.after.revenueMinor)} p={pv} strong /></div>
          <p className={cn("mt-5 border-t border-line pt-3", under && "font-medium text-warn")}>{under ? t({ ar: `أقل من الحد الأدنى ${bpsPct(pv.minMarginBps)}. ستظهر هذه الشحنات في التنبيهات.`, en: `Under the ${bpsPct(pv.minMarginBps)} floor. These orders will raise alerts.` }) : t({ ar: `الحد الأدنى للهامش ${bpsPct(pv.minMarginBps)}.`, en: `The margin floor is ${bpsPct(pv.minMarginBps)}.` })}{pv.after.belowMinimum > 0 && ` ${t({ ar: `شحنات تحت الحد: ${num(pv.after.belowMinimum)}.`, en: `Orders below it: ${num(pv.after.belowMinimum)}.` })}`}</p></>}
        <div className="mt-5 flex flex-wrap gap-2.5"><Btn type="submit" kind="primary" disabled={!body || !changed.length}>{t({ ar: "احفظ القاعدة", en: "Save the rule" })}</Btn>{changed.length > 0 && <Btn kind="quiet" onClick={() => setD(init)}>{t({ ar: "تراجع عن التعديل", en: "Undo changes" })}</Btn>}</div>
        <p className="mt-3 text-[.92rem] text-muted">{t({ ar: "آخر تعديل", en: "Last changed" })} <Ago at={rule.updatedAt} /></p></Panel></div></div>
      <Confirm open={ask} onClose={() => setAsk(false)} onYes={() => body && save.mutate(body)} busy={save.isPending} title={t({ ar: "حفظ السعر الجديد؟", en: "Save the new price?" })} yes={t({ ar: "احفظ القاعدة", en: "Save the rule" })} body={<><p className="mb-3">{t(SERVICE_LABELS[rule.service])}، {t(VEHICLE_LABELS[rule.vehicle])}، {t(COUNTRIES[rule.countryCode]!)}</p><ul className="space-y-1.5">{changed.map(({ k, label, kind }) => <li key={k} className="flex flex-wrap justify-between gap-x-4"><span className="text-muted">{t(label)}</span><span>{show(kind, rule[k])} <span className="text-muted">{t({ ar: "يصبح", en: "becomes" })}</span> <b>{show(kind, values[k] ?? 0)}</b></span></li>)}</ul></>} />
    </form>
  );
}
/** Revenue as one length: the driver's part in yellow, what stays with Daffa in carbon. */
function Bar({ label, s, max, p, strong }: { label: string; s: MarginSum; max: number; p: Preview; strong?: boolean }) {
  const { t } = useL(), w = (n: number) => `${max > 0 ? Math.max(0, (n / max) * 100) : 0}%`, loss = s.marginMinor < 0;
  return <div><div className="flex items-baseline justify-between gap-3"><span className={strong ? "font-semibold" : ""}>{label}</span><span className={cn("print text-[2rem] leading-none", s.marginBps < p.minMarginBps && "text-warn")}><bdi dir="ltr">{bpsPct(s.marginBps)}</bdi></span></div><div className="mt-1 flex h-5 bg-sunk" aria-hidden="true"><div className="bg-yellow" style={{ width: w(loss ? s.revenueMinor : s.driverMinor) }} /><div className={loss ? "bg-bad" : "bg-carbon"} style={{ width: w(loss ? 0 : s.marginMinor) }} /></div><div className="mt-1 flex flex-wrap justify-between gap-x-4 text-[.92rem]"><span>{t({ ar: "السائق", en: "Driver" })} <Money minor={s.driverMinor} currency={p.currency} /></span><span>{t({ ar: "دفّة", en: "Daffa" })} <Money minor={s.marginMinor} currency={p.currency} /></span></div></div>;
}
