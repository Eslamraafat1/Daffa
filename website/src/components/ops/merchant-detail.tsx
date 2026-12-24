"use client";
import { useState } from "react";
import { STATUS_LABELS, type OrderStatus } from "@/contract";
import { api, useAct, useApi } from "@/lib/api";
import { useRouter } from "@/i18n/routing";
import { Btn, Confirm, DataTable, Empty, fmtDate, Load, Ltr, Mark, Money, num, PageHead, Panel, pct, ROLE_LABELS, Rows, SplitBar, toast, useL } from "../portal";
import { ADMIN, CountryName, Demo, orderHref, PayTo, shortCols, Tel, useCan, Sep } from "./common";
import type { MerchantFull } from "./types";

const OVER: OrderStatus[] = ["delivered", "returned", "cancelled", "draft"];
export function MerchantDetail({ id }: { id: string }) {
  const { t } = useL(), q = useApi<MerchantFull>(`/ops/merchants/${id}`), back = { href: "/ops/merchants", label: t({ ar: "التجّار", en: "Merchants" }) };
  return q.data ? <Store m={q.data} back={back} /> : <><PageHead back={back} title={t({ ar: "تاجر", en: "Merchant" })} /><Panel flush><Load q={q} rows={9}>{() => null}</Load></Panel></>;
}
function Store({ m, back }: { m: MerchantFull; back: { href: string; label: string } }) {
  const { t, l } = useL(), router = useRouter(), admin = useCan()(ADMIN), [ask, setAsk] = useState(false), n = (s: OrderStatus) => m.byStatus[s] ?? 0, open = Object.entries(m.byStatus).reduce((a, [k, v]) => a + (OVER.includes(k as OrderStatus) ? 0 : v), 0), cur = m.currency;
  const set = useAct<unknown, boolean>((active) => api("PATCH", `/ops/merchants/${m.id}`, { body: { active } }), { refresh: ["/ops/merchants"], onDone: () => { setAsk(false); toast(m.active ? t({ ar: "أُوقف الحساب", en: "Account paused" }) : t({ ar: "أُعيد تشغيل الحساب", en: "Account reactivated" })); } });
  return (
    <>
      <PageHead back={back} title={m.name} meta={<div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1"><Mark tone={m.active ? "ok" : "bad"}>{m.active ? t({ ar: "نشط", en: "Active" }) : t({ ar: "موقوف", en: "Paused" })}</Mark><Demo on={m.isDemo} /><span><CountryName code={m.countryCode} /></span><Tel to={m.phone} />{m.email && <a href={`mailto:${m.email}`} className="link"><Ltr>{m.email}</Ltr></a>}</div>}
        actions={<><Btn icon="parcel" href={`/ops/orders?merchantId=${m.id}`}>{t({ ar: "كل شحناته", en: "All their orders" })}</Btn>{admin && (m.active ? <Btn kind="quiet" className="text-bad" onClick={() => setAsk(true)}>{t({ ar: "أوقف الحساب", en: "Pause account" })}</Btn> : <Btn kind="primary" busy={set.isPending} onClick={() => set.mutate(true)}>{t({ ar: "أعد تشغيله", en: "Reactivate" })}</Btn>)}</>} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0 space-y-6">
          <Panel title={t({ ar: "أين شحناته", en: "Where their parcels are" })}><SplitBar label={t({ ar: "الشحنات حسب الحالة", en: "Orders by state" })} fmt={num} parts={[{ id: "ok", label: t(STATUS_LABELS.delivered), value: n("delivered"), color: "ok" }, { id: "open", label: t({ ar: "مفتوحة", en: "Open" }), value: open, color: "carbon" }, { id: "back", label: t(STATUS_LABELS.returned), value: n("returned"), color: "warn" }, { id: "no", label: t(STATUS_LABELS.cancelled), value: n("cancelled"), color: "muted" }]} /></Panel>
          <Panel flush title={t({ ar: "آخر الشحنات", en: "Latest orders" })}><DataTable rows={m.orders} cols={shortCols} rowId={(o) => o.id} label={t({ ar: "آخر الشحنات", en: "Latest orders" })} onOpen={(o) => router.push(orderHref(o))} empty={<Empty compact title={t({ ar: "لم ينشئ شحنة بعد", en: "No orders yet" })} />} /></Panel>
          <Panel title={t({ ar: "عناوين الاستلام", en: "Pickup addresses" })}>{m.addresses.length ? <ul className="-my-3 divide-y divide-line">{m.addresses.map((a) => <li key={a.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 py-3"><div><b className="font-semibold">{a.label}</b> <span className="text-muted">{a.contactName}</span><p><bdi>{a.line}</bdi><Sep />{l === "en" ? a.cityEn : a.cityAr}</p></div><Tel to={a.phone} /></li>)}</ul> : <p className="text-muted">{t({ ar: "لم يضف عنوانًا بعد.", en: "None added yet." })}</p>}</Panel>
        </div>
        <div className="min-w-0 space-y-6">
          <Panel title={t({ ar: "رصيده عند دفّة", en: "Balance with Daffa" })} copy="pink"><Rows rows={[{ k: t({ ar: "جاهز للتحويل", en: "Ready to pay out" }), v: <Money minor={m.wallet.readyMinor} currency={cur} className="font-semibold" /> }, { k: t({ ar: "نقد ما زال مع السائقين", en: "Cash still with drivers" }), v: <Money minor={m.wallet.withDriversMinor} currency={cur} /> }, { k: t({ ar: "تحويل في الطريق", en: "Payout on its way" }), v: <Money minor={m.wallet.pendingPayoutMinor} currency={cur} /> }, { strong: true, k: t({ ar: "الصافي", en: "Net" }), v: <Money minor={m.wallet.netMinor} currency={cur} /> }]} /><div className="mt-4 border-t border-line pt-3"><div className="text-muted">{t({ ar: "تُحوَّل مستحقاته إلى", en: "Paid to" })}</div><PayTo party="merchant" id={m.id} /></div></Panel>
          <Panel title={t({ ar: "ما تكسبه دفّة منه", en: "What Daffa earns" })}><Rows rows={[{ k: t({ ar: "إيراد الشحن قبل الضريبة", en: "Shipping before tax" }), v: <Money minor={m.revenueMinor} currency={cur} /> }, { k: t({ ar: "الهامش", en: "Margin" }), v: <><Money minor={m.marginMinor} currency={cur} /> <span className="text-muted"><bdi dir="ltr">{pct(m.marginMinor, m.revenueMinor)}%</bdi></span></> }]} /></Panel>
          <Panel title={t({ ar: "الفريق", en: "Team" })}><ul className="-my-3 divide-y divide-line">{m.people.map((p) => <li key={p.id} className="py-3"><div className="flex justify-between gap-3"><b className="font-semibold">{p.name}</b><span className="text-muted">{t(ROLE_LABELS[p.role === "owner" ? "merchant_owner" : "merchant_staff"])}</span></div><Ltr className="break-all text-muted">{p.email}</Ltr></li>)}</ul><p className="mt-4 border-t border-line pt-3 text-muted">{t({ ar: "انضم", en: "Joined" })} {fmtDate(m.createdAt, l, "date", m.countryCode)}</p></Panel>
        </div>
      </div>
      <Confirm open={ask} onClose={() => setAsk(false)} onYes={() => set.mutate(false)} busy={set.isPending} bad title={t({ ar: `إيقاف ${m.name}؟`, en: `Pause ${m.name}?` })} body={t({ ar: "لن يستطيع إنشاء شحنات جديدة. شحناته المفتوحة ورصيده يبقيان كما هما.", en: "They can't create new orders. Open orders and their balance stay as they are." })} yes={t({ ar: "أوقف الحساب", en: "Pause account" })} />
    </>
  );
}
