"use client";
import { useCallback } from "react";
import { useApi } from "@/lib/api";
import { Link, useRouter } from "@/i18n/routing";
import { DataTable, Empty, fmtDate, Ltr, Mark, num, PageHead, Panel, pct, Search, useFilters, useL, type Col } from "../portal";
import { CountryName, CountryPick, Demo, Tel } from "./common";
import type { MerchantRow } from "./types";

const Active = ({ on }: { on: boolean }) => { const { t } = useL(); return <Mark tone={on ? "ok" : "bad"}>{on ? t({ ar: "نشط", en: "Active" }) : t({ ar: "موقوف", en: "Paused" })}</Mark>; };
const Since = ({ m }: { m: MerchantRow }) => { const { l } = useL(); return <>{fmtDate(m.createdAt, l, "date", m.country)}</>; };
const COLS: Col<MerchantRow>[] = [
  { id: "name", head: { ar: "التاجر", en: "Merchant" }, sort: (m) => m.name, cell: (m) => <div><span className="flex items-center gap-2"><Link href={`/ops/merchants/${m.id}`} className="font-medium hover:text-carbon">{m.name}</Link><Demo on={m.isDemo} /></span><div className="text-[.92rem] text-muted"><CountryName code={m.country} /></div></div> },
  { id: "active", head: { ar: "الحالة", en: "State" }, from: "sm", sort: (m) => (m.active ? 0 : 1), cell: (m) => <Active on={m.active} /> },
  { id: "phone", head: { ar: "الهاتف", en: "Phone" }, from: "md", cell: (m) => <Tel to={m.phone} /> },
  { id: "orders", head: { ar: "الشحنات", en: "Orders" }, end: true, sort: (m) => m.orders, cell: (m) => <Ltr>{num(m.orders)}</Ltr> },
  { id: "rate", head: { ar: "سُلّم منها", en: "Delivered" }, end: true, from: "sm", sort: (m) => pct(m.delivered, m.orders), cell: (m) => m.orders ? <Ltr>{pct(m.delivered, m.orders)}%</Ltr> : <span className="text-muted">—</span> },
  { id: "since", head: { ar: "انضم", en: "Joined" }, from: "lg", sort: (m) => new Date(m.createdAt).getTime(), cell: (m) => <Since m={m} /> },
];
export function Merchants() {
  const { t } = useL(), router = useRouter(), [f, setF] = useFilters(["country", "q"] as const), q = useApi<MerchantRow[]>("/ops/merchants", f), onQ = useCallback((v: string) => setF({ q: v }), [setF]);
  return <><PageHead title={t({ ar: "التجّار", en: "Merchants" })} lead={t({ ar: "افتح تاجرًا لترى فريقه وعناوينه ورصيده وهامشه.", en: "Open a merchant for their team, addresses, balance and margin." })} />
    <Panel flush><div className="flex flex-wrap items-center gap-2.5 border-b border-line p-3"><Search value={f.q} onChange={onQ} label={t({ ar: "اسم المتجر أو هاتفه أو بريده", en: "Store name, phone or email" })} className="w-full sm:w-80" /><CountryPick value={f.country} onChange={(country) => setF({ country })} /></div>
      <DataTable rows={q.data} error={q.error} retry={() => void q.refetch()} cols={COLS} rowId={(m) => m.id} label={t({ ar: "التجّار", en: "Merchants" })} onOpen={(m) => router.push(`/ops/merchants/${m.id}`)} empty={<Empty icon="store" title={t({ ar: "لا تجّار بهذا البحث", en: "No merchants match" })} body={t({ ar: "جرّب جزءًا من الاسم أو بلدًا آخر.", en: "Try part of the name, or another country." })} />} /></Panel></>;
}
