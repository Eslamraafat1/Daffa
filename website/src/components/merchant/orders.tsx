"use client";
import { useCallback, useState } from "react";
import { ORDER_STATUSES, SERVICES, STATUS_LABELS, type OrderDTO } from "@/contract";
import { useApi, useApiPages, type Overview } from "@/lib/api";
import { useRouter } from "@/i18n/routing";
import { Btn, Confirm, DataTable, Empty, PageHead, Panel, parcels, Pick, Search, SERVICE_LABELS, toast, useFilters, useL, ViewTabs, type View } from "../portal";
import { hrefOf, openPrint, orderCols, useMove } from "./common";

const KEYS = ["status", "service", "from", "to", "q"] as const;
const SUM = (o: Record<string, number> | undefined, ks: string[]) => ks.reduce((a, k) => a + (o?.[k] ?? 0), 0);
export function csvOf(rows: OrderDTO[]): string {
  // A leading = + - @ would run as a formula in a spreadsheet.
  const q = (v: string | number | null) => { const s = String(v ?? ""), safe = /^[=+\-@\t]/.test(s) && !/^\+\d+$/.test(s) ? `'${s}` : s; return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe; }, d = { EGP: 2, SAR: 2, AED: 2, QAR: 2, OMR: 3, BHD: 3, KWD: 3 };
  const dec = (m: number, c: OrderDTO["currency"]) => { const s = String(m).padStart(d[c] + 1, "0"); return `${s.slice(0, -d[c])}.${s.slice(-d[c])}`; };
  return `\uFEFF${[["code", "status", "recipient", "phone", "city", "address", "cod", "shipping", "currency", "reference", "created_at", "delivered_at"], ...rows.map((o) => [o.code, o.status, o.recipientName, o.recipientPhone, o.cityEn, o.addressLine, dec(o.codMinor, o.currency), dec(o.priceMinor, o.currency), o.currency, o.reference, o.createdAt, o.deliveredAt])].map((r) => r.map(q).join(",")).join("\r\n")}`;
}
export function download(name: string, text: string, type = "text/csv;charset=utf-8") { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement("a"); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); }

export function Orders() {
  const { t, l } = useL(), router = useRouter(), [f, setF] = useFilters(KEYS), pages = useApiPages<OrderDTO>("/orders", f), n = useApi<Overview>("/merchant/overview").data?.byStatus, [kill, setKill] = useState<OrderDTO[] | null>(null), [clear, setClear] = useState<(() => void) | null>(null);
  const rows = pages.data?.pages.flatMap((p) => p.items), views: View[] = [
    { id: "all", label: t({ ar: "الكل", en: "All" }), filters: {} }, { id: "open", label: t({ ar: "المفتوحة", en: "Open" }), filters: { status: "open" } }, { id: "out", label: t({ ar: "خرجت للتسليم", en: "Out for delivery" }), filters: { status: "out_for_delivery" } }, { id: "failed", label: t({ ar: "تعذّر تسليمها", en: "Failed" }), filters: { status: "delivery_failed" } }, { id: "done", label: t({ ar: "سُلّمت", en: "Delivered" }), filters: { status: "delivered" } },
  ];
  const cancel = useMove(), onQ = useCallback((q: string) => setF({ q }), [setF]), filtered = KEYS.some((k) => f[k]);
  const doCancel = async () => { const list = kill ?? []; let ok = 0; for (const o of list) { try { await cancel.mutateAsync({ id: o.id, to: "cancelled" }); ok++; } catch { /* the toast already explains it */ } } setKill(null); clear?.(); if (ok) toast(t({ ar: `أُلغيت ${parcels(ok, "ar")}`, en: `${parcels(ok, "en")} cancelled` })); };
  return (
    <>
      <PageHead title={t({ ar: "الشحنات", en: "Orders" })} actions={<><Btn href="/merchant/orders/import" icon="upload">{t({ ar: "استورد ملفًا", en: "Import a file" })}</Btn><Btn href="/merchant/orders/new" kind="primary" icon="plus" className="max-md:hidden">{t({ ar: "شحنة جديدة", en: "New order" })}</Btn></>} />
      <Panel flush>
        <ViewTabs storageKey="merchant-orders" builtin={views} filters={f} onPick={(x) => setF(x, true)} counts={n && { all: SUM(n, Object.keys(n)), open: SUM(n, ORDER_STATUSES.filter((s) => !["draft", "delivered", "returned", "cancelled"].includes(s))), out: n.out_for_delivery ?? 0, failed: n.delivery_failed ?? 0, done: n.delivered ?? 0 }} />
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-3">
          <Search value={f.q} onChange={onQ} label={t({ ar: "كود أو اسم أو جوال أو مرجع", en: "Code, name, phone or reference" })} className="w-full sm:w-72" />
          <Pick label={t({ ar: "كل الحالات", en: "Any status" })} value={f.status} onChange={(status) => setF({ status })} options={[{ value: "open", label: t({ ar: "المفتوحة", en: "Open" }) }, ...ORDER_STATUSES.map((s) => ({ value: s, label: t(STATUS_LABELS[s]) }))]} />
          <Pick label={t({ ar: "كل الخدمات", en: "Any service" })} value={f.service} onChange={(service) => setF({ service })} options={SERVICES.map((s) => ({ value: s, label: t(SERVICE_LABELS[s]) }))} />
          {(["from", "to"] as const).map((k) => <label key={k} className="flex items-center gap-2 text-[.95rem] text-muted">{k === "from" ? t({ ar: "من", en: "From" }) : t({ ar: "إلى", en: "To" })}<input type="date" value={f[k]} max={k === "from" ? f.to || undefined : undefined} min={k === "to" ? f.from || undefined : undefined} onChange={(e) => setF({ [k]: e.target.value })} className="field field-sm w-auto! text-ink" /></label>)}
          {filtered && <Btn kind="quiet" onClick={() => setF({}, true)}>{t({ ar: "امسح التصفية", en: "Clear filters" })}</Btn>}
        </div>
        <DataTable rows={rows} error={pages.error} retry={() => void pages.refetch()} cols={orderCols} rowId={(o) => o.id} label={t({ ar: "الشحنات", en: "Orders" })} onOpen={(o) => router.push(hrefOf(o))}
          more={{ has: !!pages.hasNextPage, busy: pages.isFetchingNextPage, load: () => void pages.fetchNextPage() }}
          bulk={(sel, clr) => { const can = sel.filter((o) => ["draft", "confirmed", "offering", "assigned"].includes(o.status)); return <><Btn icon="print" onClick={() => openPrint(l, sel.map((o) => o.code))}>{t({ ar: "اطبع البوالص", en: "Print waybills" })}</Btn><Btn icon="download" onClick={() => download(`daffa-orders-${new Date().toISOString().slice(0, 10)}.csv`, csvOf(sel))}>{t({ ar: "نزّل CSV", en: "Download CSV" })}</Btn>{can.length > 0 && <Btn icon="close" onClick={() => { setKill(can); setClear(() => clr); }}>{t({ ar: `ألغِ ${parcels(can.length, "ar")}`, en: `Cancel ${parcels(can.length, "en")}` })}</Btn>}</>; }}
          empty={filtered ? <Empty icon="search" title={t({ ar: "لا شحنات بهذه التصفية", en: "No orders match these filters" })} body={t({ ar: "وسّع التاريخ أو امسح التصفية.", en: "Widen the dates or clear the filters." })} action={<Btn onClick={() => setF({}, true)}>{t({ ar: "امسح التصفية", en: "Clear filters" })}</Btn>} /> : <Empty title={t({ ar: "لا شحنات بعد", en: "No orders yet" })} body={t({ ar: "أنشئ شحنة واحدة، أو استورد ملفًا كاملًا من متجرك.", en: "Create one, or import a whole file from your store." })} action={<Btn kind="primary" href="/merchant/orders/new" icon="plus">{t({ ar: "أنشئ شحنة", en: "Create an order" })}</Btn>} />} />
      </Panel>
      <Confirm open={!!kill} onClose={() => setKill(null)} onYes={() => void doCancel()} busy={cancel.isPending} bad title={t({ ar: `إلغاء ${parcels(kill?.length ?? 0, "ar")}؟`, en: `Cancel ${parcels(kill?.length ?? 0, "en")}?` })} body={t({ ar: "لن يستلمها سائق، ولا تُحسب عليك رسوم. لا يمكن التراجع عن الإلغاء.", en: "No driver will collect them and you pay nothing. This can't be undone." })} yes={t({ ar: "ألغِ الشحنات", en: "Cancel orders" })} />
    </>
  );
}
