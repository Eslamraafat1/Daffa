"use client";
import { useCallback, useMemo } from "react";
import { ORDER_STATUSES, SERVICES, STATUS_LABELS, type OrderDTO } from "@/contract";
import { useApi, useApiPages } from "@/lib/api";
import { useRouter } from "@/i18n/routing";
import { Btn, DataTable, Empty, PageHead, Panel, Pick, Search, SERVICE_LABELS, useFilters, useL, ViewTabs, type View } from "../portal";
import { csvOf, download } from "../merchant/orders";
import { cleanName, CountryPick, openPrint, orderCols, orderHref } from "./common";
import type { DriverRow, MerchantRow } from "./types";

const KEYS = ["status", "country", "service", "driverId", "merchantId", "from", "to", "q"] as const;
export function Orders() {
  const { t, l } = useL(), router = useRouter(), [f, setF] = useFilters(KEYS), pages = useApiPages<OrderDTO>("/orders", f), rows = useMemo(() => pages.data?.pages.flatMap((p) => p.items), [pages.data]), onQ = useCallback((q: string) => setF({ q }), [setF]), filtered = KEYS.some((k) => f[k]);
  const drivers = useApi<DriverRow[]>("/ops/drivers", { status: "approved", country: f.country }).data, merchants = useApi<MerchantRow[]>("/ops/merchants", { country: f.country }).data;
  const views: View[] = [{ id: "all", label: t({ ar: "الكل", en: "All" }), filters: {} }, { id: "open", label: t({ ar: "المفتوحة", en: "Open" }), filters: { status: "open" } }, { id: "wait", label: t({ ar: "بلا سائق", en: "No driver" }), filters: { status: "confirmed" } }, { id: "out", label: t({ ar: "خرجت للتسليم", en: "Out for delivery" }), filters: { status: "out_for_delivery" } }, { id: "failed", label: t({ ar: "تعذّر تسليمها", en: "Failed" }), filters: { status: "delivery_failed" } }, { id: "done", label: t({ ar: "سُلّمت", en: "Delivered" }), filters: { status: "delivered" } }];
  return (
    <>
      <PageHead title={t({ ar: "الشحنات", en: "Orders" })} lead={t({ ar: "كل شحنات كل التجّار. ابحث بالكود أو جوال المستلم أو مرجع التاجر.", en: "Every parcel of every merchant. Search by code, recipient phone or the merchant's reference." })} />
      <Panel flush>
        <ViewTabs storageKey="ops-orders" builtin={views} filters={f} onPick={(x) => setF(x, true)} />
        <div className="flex flex-wrap items-center gap-2.5 border-b border-line p-3">
          <Search value={f.q} onChange={onQ} label={t({ ar: "كود أو اسم أو جوال أو مرجع", en: "Code, name, phone or reference" })} className="w-full sm:w-72" />
          <CountryPick value={f.country} onChange={(country) => setF({ country, driverId: "", merchantId: "" })} />
          <Pick label={t({ ar: "كل الحالات", en: "Any status" })} value={f.status} onChange={(status) => setF({ status })} options={[{ value: "open", label: t({ ar: "المفتوحة", en: "Open" }) }, ...ORDER_STATUSES.map((s) => ({ value: s, label: t(STATUS_LABELS[s]) }))]} />
          <Pick label={t({ ar: "كل الخدمات", en: "Any service" })} value={f.service} onChange={(service) => setF({ service })} options={SERVICES.map((s) => ({ value: s, label: t(SERVICE_LABELS[s]) }))} />
          <Pick label={t({ ar: "كل التجّار", en: "Any merchant" })} value={f.merchantId} onChange={(merchantId) => setF({ merchantId })} options={(merchants ?? []).map((m) => ({ value: m.id, label: m.name }))} />
          <Pick label={t({ ar: "كل السائقين", en: "Any driver" })} value={f.driverId} onChange={(driverId) => setF({ driverId })} options={(drivers ?? []).map((d) => ({ value: d.id, label: cleanName(d.name) }))} />
          {(["from", "to"] as const).map((k) => <label key={k} className="flex items-center gap-2 text-[.95rem] text-muted">{k === "from" ? t({ ar: "من", en: "From" }) : t({ ar: "إلى", en: "To" })}<input type="date" value={f[k]} max={k === "from" ? f.to || undefined : undefined} min={k === "to" ? f.from || undefined : undefined} onChange={(e) => setF({ [k]: e.target.value })} className="field field-sm w-auto! text-ink" /></label>)}
          {filtered && <Btn kind="quiet" onClick={() => setF({}, true)}>{t({ ar: "امسح التصفية", en: "Clear filters" })}</Btn>}
        </div>
        <DataTable rows={rows} error={pages.error} retry={() => void pages.refetch()} cols={orderCols} rowId={(o) => o.id} label={t({ ar: "الشحنات", en: "Orders" })} onOpen={(o) => router.push(orderHref(o))}
          more={{ has: !!pages.hasNextPage, busy: pages.isFetchingNextPage, load: () => void pages.fetchNextPage() }}
          bulk={(sel) => <><Btn icon="print" onClick={() => openPrint(l, sel.map((o) => o.code))}>{t({ ar: "اطبع البوالص", en: "Print waybills" })}</Btn><Btn icon="download" onClick={() => download(`daffa-orders-${new Date().toISOString().slice(0, 10)}.csv`, csvOf(sel))}>{t({ ar: "نزّل CSV", en: "Download CSV" })}</Btn></>}
          empty={<Empty icon="search" title={t({ ar: "لا شحنات بهذه التصفية", en: "No orders match" })} body={t({ ar: "وسّع التاريخ أو امسح التصفية.", en: "Widen the dates or clear the filters." })} action={filtered && <Btn onClick={() => setF({}, true)}>{t({ ar: "امسح التصفية", en: "Clear filters" })}</Btn>} />} />
      </Panel>
    </>
  );
}
