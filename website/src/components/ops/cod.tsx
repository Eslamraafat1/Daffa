"use client";
import { useMemo, useState } from "react";
import { CURRENCIES, parseMoney } from "@/contract/money";
import { api, newKey, useAct, useApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Ago, Btn, Code, count, Empty, Load, Mark, Meter, Money, money, PageHead, Panel, parcels, toast, useFilters, useL } from "../portal";
import { cleanName, COUNTRIES, countryOf, CountryTabs } from "./common";
import type { CashRow } from "./types";

/** A counting table: the driver's slips on one side, the money on the desk on the other. */
export function Cash() {
  const { t, l } = useL(), [f, setF] = useFilters(["c", "d"] as const), q = useApi<CashRow[]>("/ops/cod");
  return (
    <>
      <PageHead title={t({ ar: "النقد مع السائقين", en: "Cash with drivers" })} lead={t({ ar: "عُدّ ما يسلّمه السائق، وطابقه مع شحناته، ثم سجّل الإيداع. بعدها يصبح المبلغ جاهزًا للتحويل إلى التاجر.", en: "Count what the driver hands over, match it to their parcels and record the deposit. It is then ready to pay to merchants." })} />
      <Load q={q}>{(all) => { const chosen = all.find((x) => x.driverId === f.d), n = Object.fromEntries(Object.keys(COUNTRIES).map((k) => [k, all.filter((x) => countryOf(x.currency) === k).length])), c = chosen ? countryOf(chosen.currency) : COUNTRIES[f.c] ? f.c : (Object.entries(n).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "EG"), rows = all.filter((x) => countryOf(x.currency) === c), sum = rows.reduce((a, x) => a + x.heldMinor, 0), row = chosen ?? rows[0];
        return <><div className="mb-5"><CountryTabs value={c} onChange={(x) => setF({ c: x, d: "" })} counts={n} /></div>
          {!row ? <Panel flush><Empty icon="cash" title={t({ ar: "لا نقد مع السائقين هنا", en: "No cash with drivers here" })} body={t({ ar: "كل ما حُصّل في هذا البلد سُلّم وسُجّل.", en: "Everything collected in this country has been handed in and recorded." })} /></Panel> :
            <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[21rem_minmax(0,1fr)]">
              <Panel flush title={t({ ar: "السائقون", en: "Drivers" })} side={<Money minor={sum} currency={row.currency} className="font-semibold" />} className="self-start"><ul>{rows.map((x) => <li key={x.driverId}><button type="button" aria-current={x === row} onClick={() => setF({ c, d: x.driverId })} className={cn("block w-full border-b border-line px-5 py-3 text-start -outline-offset-2 hover:bg-sunk", x === row && "bg-sunk shadow-[inset_4px_0_0_var(--yellow)] rtl:shadow-[inset_-4px_0_0_var(--yellow)]")}><span className="mb-1.5 flex items-baseline justify-between gap-3"><b className="font-semibold">{cleanName(x.driver)}</b><Money minor={x.heldMinor} currency={x.currency} /></span><Meter value={x.heldMinor} max={x.limitMinor} label={t({ ar: "من حد النقد", en: "Of the cash limit" })} note={<span className="flex justify-between gap-3"><span>{t({ ar: "الحد", en: "Limit" })} {money(x.limitMinor, x.currency, l)}</span><span>{t({ ar: "أقدمه", en: "Oldest" })} <Ago at={x.oldest} /></span></span>} />{x.level === "blocked" && <span className="mt-1 block"><Mark tone="bad">{t({ ar: "العروض متوقفة عنه", en: "Offers are stopped" })}</Mark></span>}</button></li>)}</ul></Panel>
              <Count key={`${row.driverId}${row.collections.length}`} r={row} />
            </div>}</>; }}</Load>
    </>
  );
}
function Count({ r }: { r: CashRow }) {
  const { t, l } = useL(), [on, setOn] = useState(() => new Set(r.collections.map((x) => x.id))), [typed, setTyped] = useState(""), [key] = useState(newKey), cur = r.currency;
  const picked = useMemo(() => r.collections.filter((x) => on.has(x.id)), [r.collections, on]), want = picked.reduce((a, x) => a + x.amountMinor, 0), got = typed.trim() ? parseMoney(typed, cur) : null, diff = got === null ? null : got - want, ok = diff === 0 && want > 0;
  // When the desk is off by exactly one parcel, that parcel is almost always the reason.
  const hint = diff && diff < 0 ? picked.find((x) => x.amountMinor === -diff) : diff ? r.collections.find((x) => !on.has(x.id) && x.amountMinor === diff) : undefined;
  const flip = (id: string) => setOn((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const save = useAct<{ amountMinor: number }, void>(() => api("POST", "/ops/cod/deposit", { body: { driverId: r.driverId, collectionIds: picked.map((x) => x.id), countedMinor: got }, key }), { refresh: ["/ops/cod", "/ops/payouts", "/ops/ledger", "/ops/drivers", "/ops/board"], onDone: (x) => toast(t({ ar: `سُجّل إيداع ${money(x.amountMinor, cur, "ar")}`, en: `Deposit of ${money(x.amountMinor, cur, "en")} recorded` })) });
  return (
    <form className="min-w-0 bg-surface" onSubmit={(e) => { e.preventDefault(); if (ok) save.mutate(); }}>
      <div className="flex min-h-13 flex-wrap items-center gap-x-4 rounded-t-sheet copy-yellow px-5 py-2.5"><h2 className="text-[1.06rem] font-semibold">{t({ ar: `ما يسلّمه ${cleanName(r.driver)}`, en: `What ${cleanName(r.driver)} is handing in` })}</h2><button type="button" className="ms-auto min-h-10 font-medium underline underline-offset-4" onClick={() => setOn(on.size === r.collections.length ? new Set() : new Set(r.collections.map((x) => x.id)))}>{on.size === r.collections.length ? t({ ar: "ألغِ تحديد الكل", en: "Clear all" }) : t({ ar: "حدّد الكل", en: "Select all" })}</button></div>
      <ul>{r.collections.map((x) => <li key={x.id} className={cn("border-b border-line", hint?.id === x.id && "bg-sunk")}><label className="flex min-h-14 cursor-pointer items-center gap-4 px-5 py-2 hover:bg-sunk"><input type="checkbox" className="ck" checked={on.has(x.id)} onChange={() => flip(x.id)} /><span className="min-w-0 flex-1"><Code>{x.code}</Code><span className="block truncate text-[.93rem] text-muted"><bdi>{x.merchant}</bdi> · <Ago at={x.at} /></span></span><Money minor={x.amountMinor} currency={cur} className={on.has(x.id) ? "font-semibold" : "text-muted"} /></label></li>)}</ul>
      <div className="grid gap-5 p-5 md:grid-cols-2">
        <div><div className="text-muted">{picked.length ? t({ ar: `المطلوب عن ${count(picked.length, "ar", ["شحنة واحدة", "شحنتين", "شحنات", "شحنة"], ["", ""])}`, en: `Expected for ${parcels(picked.length, "en")}` }) : t({ ar: "لم تحدّد شحنة", en: "No parcel selected" })}</div><div className="font-display text-3xl font-bold leading-relaxed"><Money minor={want} currency={cur} /></div></div>
        <label className="block font-medium">{t({ ar: "المبلغ الذي عددته", en: "The amount you counted" })}<span className="relative mt-1.5 block"><input inputMode="decimal" autoComplete="off" dir="ltr" value={typed} onChange={(e) => setTyped(e.target.value)} aria-invalid={!!typed.trim() && !ok} aria-describedby="diff" className="field text-xl font-semibold rtl:pl-20! rtl:text-right ltr:pr-20!" /><span className="absolute inset-y-0 end-3 flex items-center font-normal text-muted">{CURRENCIES[cur][l === "en" ? "en" : "ar"]}</span></span></label>
      </div>
      <div className="flex flex-wrap items-center gap-4 border-t-2 border-ink px-5 py-4"><p id="diff" role="status" className="min-w-0 flex-1 basis-60">{!typed.trim() ? <span className="text-muted">{t({ ar: "لا يُسجَّل الإيداع حتى يتطابق المبلغان تمامًا.", en: "The deposit is recorded only when both amounts match exactly." })}</span> : got === null ? <b className="text-bad">{t({ ar: "اكتب مبلغًا صحيحًا", en: "Enter a valid amount" })}</b> : ok ? <Mark tone="ok">{t({ ar: "المبلغ مطابق", en: "It matches" })}</Mark> : <><b className="text-bad">{diff! < 0 ? t({ ar: "ينقص", en: "Short by" }) : t({ ar: "يزيد", en: "Over by" })} <Money minor={Math.abs(diff!)} currency={cur} /></b>{hint && <span className="block">{t({ ar: "الفرق يساوي شحنة", en: "That is exactly parcel" })} <Code>{hint.code}</Code> <button type="button" className="link font-medium" onClick={() => flip(hint.id)}>{diff! < 0 ? t({ ar: "استبعدها", en: "Leave it out" }) : t({ ar: "أضفها", en: "Add it" })}</button></span>}</>}</p><Btn type="submit" kind="primary" icon="cash" disabled={!ok} busy={save.isPending}>{t({ ar: "سجّل الإيداع", en: "Record the deposit" })}</Btn></div>
      <p className="border-t border-line px-5 py-3 text-[.93rem] text-muted">{t({ ar: "أخطأت في إيداع سابق؟ اعكسه من", en: "A past deposit was wrong? Reverse it in the" })} <Link href="/ops/ledger?kind=deposit" className="link">{t({ ar: "دفتر القيود", en: "ledger" })}</Link>.</p>
    </form>
  );
}
