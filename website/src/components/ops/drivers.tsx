"use client";
import { useCallback } from "react";
import { useApi } from "@/lib/api";
import { Link, useRouter } from "@/i18n/routing";
import { DataTable, DRIVER_STATUS, Empty, Icon, Ltr, Mark, num, PageHead, Panel, pct, Pick, Search, useFilters, useL, VEHICLE_LABELS, ViewTabs, type Col, type View } from "../portal";
import { cleanName, CountryName, CountryPick, Demo, Tel, Sep } from "./common";
import type { DriverRow, DriverStatus } from "./types";

export const driverTone = (s: DriverStatus) => (s === "approved" ? "ok" as const : s === "suspended" || s === "rejected" ? "bad" as const : "move" as const);
const Place = ({ d }: { d: DriverRow }) => { const { l } = useL(); return <>{l === "en" ? d.cityEn : d.cityAr}<Sep /><CountryName code={d.country} /></>; };
const State = ({ d }: { d: DriverRow }) => { const { t } = useL(); return d.status === "approved" ? <Mark tone={d.online ? "ok" : "idle"}>{d.online ? t({ ar: "في الوردية", en: "On shift" }) : t({ ar: "خارج الوردية", en: "Off shift" })}</Mark> : <Mark tone={driverTone(d.status)}>{t(DRIVER_STATUS[d.status]!)}</Mark>; };
const Vehicle = ({ d }: { d: DriverRow }) => { const { t } = useL(); return d.vehicle ? <span className="flex items-center gap-2"><Icon name={VEHICLE_LABELS[d.vehicle].icon} />{t(VEHICLE_LABELS[d.vehicle])} <span dir="auto" className="text-muted">{d.plate}</span></span> : <span className="text-muted">—</span>; };
const COLS: Col<DriverRow>[] = [
  { id: "name", head: { ar: "السائق", en: "Driver" }, sort: (d) => cleanName(d.name), cell: (d) => <div><span className="flex items-center gap-2"><Link href={`/ops/drivers/${d.id}`} className="font-medium hover:text-carbon">{cleanName(d.name)}</Link><Demo on={d.isDemo} /></span><div className="text-[.92rem] text-muted"><Place d={d} /></div><div className="mt-0.5 sm:hidden"><State d={d} /></div></div> },
  { id: "state", head: { ar: "الحالة", en: "State" }, from: "sm", sort: (d) => (d.online ? 0 : 1), cell: (d) => <State d={d} /> },
  { id: "phone", head: { ar: "الهاتف", en: "Phone" }, from: "md", cell: (d) => <Tel to={d.phone} /> },
  { id: "vehicle", head: { ar: "المركبة", en: "Vehicle" }, from: "lg", sort: (d) => d.vehicle ?? "", cell: (d) => <Vehicle d={d} /> },
  { id: "done", head: { ar: "سلّم", en: "Delivered" }, end: true, sort: (d) => d.completed, cell: (d) => <Ltr>{num(d.completed)}</Ltr> },
  { id: "rate", head: { ar: "نسبة النجاح", en: "Success" }, end: true, from: "sm", sort: (d) => pct(d.completed, d.completed + d.failed), cell: (d) => d.completed + d.failed ? <Ltr>{pct(d.completed, d.completed + d.failed)}%</Ltr> : <span className="text-muted">—</span> },
  { id: "rel", head: { ar: "الالتزام", en: "Reliability" }, end: true, from: "lg", sort: (d) => d.reliability, cell: (d) => <Ltr>{Math.round(d.reliability / 10)}</Ltr> },
];
export function Drivers() {
  const { t } = useL(), router = useRouter(), [f, setF] = useFilters(["status", "country", "q"] as const), q = useApi<DriverRow[]>("/ops/drivers", f), onQ = useCallback((v: string) => setF({ q: v }), [setF]);
  const views: View[] = [{ id: "all", label: t({ ar: "الكل", en: "All" }), filters: {} }, { id: "ok", label: t({ ar: "المعتمدون", en: "Approved" }), filters: { status: "approved" } }, { id: "off", label: t({ ar: "الموقوفون", en: "Suspended" }), filters: { status: "suspended" } }];
  return <><PageHead title={t({ ar: "السائقون", en: "Drivers" })} lead={t({ ar: "من يعمل الآن، وكم سلّم، وكيف تصل إليه.", en: "Who is working, how much they've delivered and how to reach them." })} />
    <Panel flush><ViewTabs storageKey="ops-drivers" builtin={views} filters={f} onPick={(x) => setF(x, true)} />
      <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-3"><Search value={f.q} onChange={onQ} label={t({ ar: "اسم أو هاتف أو لوحة", en: "Name, phone or plate" })} className="w-full sm:w-72" /><CountryPick value={f.country} onChange={(country) => setF({ country })} /><Pick label={t({ ar: "كل الحالات", en: "Any state" })} value={f.status} onChange={(status) => setF({ status })} options={Object.entries(DRIVER_STATUS).map(([value, x]) => ({ value, label: t(x) }))} /></div>
      <DataTable rows={q.data} error={q.error} retry={() => void q.refetch()} cols={COLS} rowId={(d) => d.id} label={t({ ar: "السائقون", en: "Drivers" })} onOpen={(d) => router.push(`/ops/drivers/${d.id}`)} empty={<Empty icon="van" title={t({ ar: "لا سائقين بهذه التصفية", en: "No drivers match" })} body={t({ ar: "جرّب بلدًا آخر أو امسح البحث.", en: "Try another country or clear the search." })} />} /></Panel></>;
}
