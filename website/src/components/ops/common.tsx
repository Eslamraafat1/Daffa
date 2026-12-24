"use client";
import type { ReactNode } from "react";
import { FAIL_REASONS, type Currency, type FailReason, type OrderDTO, type Role } from "@/contract";
import type { PayoutMethodDTO } from "@/contract";
import type { Blocker, Reason } from "@/engines/dispatch";
import { api, newKey, useAct, useApi } from "@/lib/api";
import { cn, type L } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Ago, Btn, Code, CopyBtn, Empty, km, Ltr, Mark, Money, num, PageHead, Panel, Pick, StatusMark, Tabs, useL, useMe, type Col } from "../portal";

export const COUNTRIES: Record<string, L & { currency: Currency }> = {
  EG: { ar: "مصر", en: "Egypt", currency: "EGP" }, SA: { ar: "السعودية", en: "Saudi Arabia", currency: "SAR" }, AE: { ar: "الإمارات", en: "UAE", currency: "AED" }, OM: { ar: "عُمان", en: "Oman", currency: "OMR" },
  BH: { ar: "البحرين", en: "Bahrain", currency: "BHD" }, KW: { ar: "الكويت", en: "Kuwait", currency: "KWD" }, QA: { ar: "قطر", en: "Qatar", currency: "QAR" },
};
export const COUNTRY_CODES = Object.keys(COUNTRIES);
export const countryOf = (c: Currency) => COUNTRY_CODES.find((k) => COUNTRIES[k]!.currency === c)!;
export const CountryName = ({ code }: { code: string }) => { const { t } = useL(); return <>{COUNTRIES[code] ? t(COUNTRIES[code]) : code}</>; };
/** One country at a time keeps one currency on screen. */
export function CountryTabs({ value, onChange, counts, all, only }: { value: string; onChange: (c: string) => void; counts?: Record<string, number>; /** Adds a first tab for every country together. */ all?: boolean; only?: string[] }) {
  const { t } = useL(), list = COUNTRY_CODES.filter((c) => !only || only.includes(c));
  return <Tabs label={t({ ar: "البلد", en: "Country" })} value={value || "all"} onChange={(k) => onChange(k === "all" ? "" : k)} tabs={[...(all ? [{ id: "all", label: t({ ar: "كل البلدان", en: "All countries" }) }] : []), ...list.map((c) => ({ id: c, label: t(COUNTRIES[c]!), count: counts?.[c] || undefined }))]} />;
}
export const CountryPick = ({ value, onChange }: { value: string; onChange: (v: string) => void }) => { const { t } = useL(); return <Pick label={t({ ar: "كل البلدان", en: "Any country" })} value={value} onChange={onChange} options={COUNTRY_CODES.map((c) => ({ value: c, label: t(COUNTRIES[c]!) }))} />; };

/* ---------- roles ---------- */
export const DISPATCH: Role[] = ["dispatcher", "admin"], FINANCE: Role[] = ["finance", "admin"], ADMIN: Role[] = ["admin"];
export const useCan = () => { const me = useMe(); return (roles: Role[]) => roles.includes(me.role); };
/** The server refuses anyway; this only says it in words before the person tries. */
export function Gate({ allow, title, children }: { allow: "DISPATCH" | "FINANCE" | "ADMIN"; title: L; children: ReactNode }) {
  const { t } = useL(), can = useCan(); if (can({ DISPATCH, FINANCE, ADMIN }[allow])) return <>{children}</>;
  return <><PageHead title={t(title)} /><Panel flush><Empty icon="lock" title={t({ ar: "هذه الصفحة خارج صلاحياتك", en: "This page is outside your role" })} body={t({ ar: "إن كنت تحتاجها في عملك، اطلب من مدير الحسابات أن يغيّر دورك.", en: "If your work needs it, ask an admin to change your role." })} action={<Btn href="/ops" kind="primary">{t({ ar: "عد إلى غرفة التحكم", en: "Back to the control room" })}</Btn>} /></Panel></>;
}
/** Seeded or simulated records say so wherever they could be taken for real ones. */
export const Demo = ({ on }: { on?: boolean }) => { const { t } = useL(); return on ? <span className="whitespace-nowrap border border-dashed border-current px-1.5 text-[.82rem] text-muted">{t({ ar: "تجريبي", en: "Demo" })}</span> : null; };
export const cleanName = (n: string) => n.replace(/\s*\(تجريبي\)$/, "");
export const Tel = ({ to }: { to: string | null | undefined }) => { const { t } = useL(); return to ? <a href={`tel:${to}`} aria-label={t({ ar: `اتصل بالرقم ${to}`, en: `Call ${to}` })} className="link whitespace-nowrap"><bdi dir="ltr">{to.replace(/^(\+20|\+9\d\d)(\d{2,3})(\d{3})(\d+)$/, "$1 $2 $3 $4")}</bdi></a> : <span className="text-muted">—</span>; };

/** Where this party asked to be paid. Finance needs it whole to make the transfer; the server masks it for dispatch. */
export function PayTo({ party, id }: { party: "merchant" | "driver"; id: string }) {
  const { t } = useL(), q = useApi<PayoutMethodDTO>("/ops/payout-method", { party, partyId: id }), m = q.data?.method, code = m && (m.kind === "bank" ? m.iban : m.phone);
  if (q.isPending) return <div className="skeleton h-12" />; if (!m || !code) return <p className={q.error ? "text-bad" : "text-warn"}>{q.error ? t({ ar: "تعذّر تحميل وجهة التحويل.", en: "Couldn\u0027t load the payout destination." }) : t({ ar: "لم يحدّد بعد أين تُحوَّل مستحقاته. اطلب منه إضافتها من حسابه.", en: "They haven\u0027t said where to pay them. Ask them to add it in their account." })}</p>;
  return <div className="flex items-center gap-3"><div className="min-w-0 flex-1"><div>{m.kind === "wallet" && !m.bankName ? t({ ar: "محفظة هاتف", en: "Phone wallet" }) : m.bankName}<Sep />{m.holderName}</div><Ltr className="break-all font-semibold tabular-nums">{m.kind === "bank" ? code.replace(/(.{4})(?=.)/g, "$1 ") : code}</Ltr></div>{!q.data?.masked && <CopyBtn text={code} label={{ ar: "انسخ رقم الحساب", en: "Copy the account number" }} />}</div>;
}

/* ---------- dispatch words ---------- */
export const BLOCKERS: Record<Blocker, L> = {
  offline: { ar: "خارج الوردية", en: "Off shift" }, unverified: { ar: "حسابه غير معتمد", en: "Not approved yet" }, wrong_zone: { ar: "يعمل في بلد آخر", en: "Works in another country" }, vehicle_too_small: { ar: "مركبته أصغر من المطلوب", en: "Vehicle too small" },
  over_capacity: { ar: "لا تتسع حمولته", en: "No room for the weight" }, too_many_orders: { ar: "بلغ حد الشحنات", en: "At the order limit" }, cash_limit: { ar: "سيتجاوز حد النقد", en: "Would pass the cash limit" }, too_far: { ar: "أبعد من 25 كم", en: "More than 25 km away" }, already_declined: { ar: "اعتذر عنها قبل قليل، أو معه عرض آخر", en: "Declined recently, or has another offer" },
};
export const REASONS: Record<Reason["key"], L> = { distance: { ar: "القرب", en: "Distance" }, load: { ar: "الحمولة", en: "Load" }, route_fit: { ar: "طريقه", en: "Route" }, reliability: { ar: "الالتزام", en: "Record" }, fairness: { ar: "الدور", en: "Turn" } };
export function reasonDetail(r: Reason, l: string): string {
  const say = (ar: string, en: string) => (l === "en" ? en : ar);
  if (r.key === "distance") return say(`${km(r.detail, l)} عن الاستلام`, `${km(r.detail, l)} to pickup`);
  if (r.key === "load") return say(`معه ${r.detail} الآن`, `Carrying ${r.detail}`);
  if (r.key === "route_fit") return r.detail ? say(`يزيد طريقه ${km(r.detail, l)}`, `Adds ${km(r.detail, l)}`) : say("بلا محطة قادمة", "No next stop");
  if (r.key === "reliability") return say(`${Math.round(r.detail / 10)} من 100`, `${Math.round(r.detail / 10)} of 100`);
  return say(`ينتظر منذ ${num(r.detail)} دقيقة`, `Idle for ${num(r.detail)} min`);
}
export const OFFER_STATUS: Record<string, L & { tone: "ok" | "warn" | "bad" | "move" | "idle" }> = { pending: { ar: "ينتظر رده", en: "Awaiting answer", tone: "move" }, accepted: { ar: "قبل", en: "Accepted", tone: "ok" }, declined: { ar: "اعتذر", en: "Declined", tone: "warn" }, expired: { ar: "انتهت المهلة", en: "Timed out", tone: "warn" }, superseded: { ar: "حلّ محله إسناد آخر", en: "Replaced", tone: "idle" } };
/** The five parts of a score, each as long as the points it could earn and filled as far as it did. */
export function Score({ reasons, open }: { reasons: Reason[]; open?: boolean }) {
  const { t, l } = useL(); if (!reasons.length) return <p className="text-muted">{t({ ar: "أُسندت دون مفاضلة.", en: "Assigned without scoring." })}</p>;
  return <ul className={cn("grid gap-x-3 gap-y-2 text-[.88rem]", open ? "grid-cols-[repeat(auto-fit,minmax(8rem,1fr))]" : "max-w-2xl grid-cols-5 gap-x-2")}>{reasons.map((r) => <li key={r.key} title={reasonDetail(r, l)}><div className={open ? "flex items-baseline justify-between gap-2" : "leading-snug"}><span className={cn("text-muted", !open && "block")}>{t(REASONS[r.key])}</span><bdi dir="ltr" className="tabular-nums">{r.points}<span className="text-muted">/{r.weight}</span></bdi></div><div className="mt-0.5 h-1.5 bg-sunk"><div className="h-full bg-carbon" style={{ width: `${r.score * 100}%` }} /></div>{open && <div className="mt-0.5 leading-snug text-muted">{reasonDetail(r, l)}</div>}</li>)}</ul>;
}

/* ---------- orders ---------- */
export const ORDER_PATHS = ["/ops/board", "/orders", "/ops/orders", "/ops/drivers"];
export type MoveBody = { id: string; to: OrderDTO["status"]; reason?: FailReason; note?: string; cashCollectedMinor?: number };
export const useOpsMove = (onDone?: (o: OrderDTO) => void) => useAct<OrderDTO, MoveBody>(({ id, ...body }) => api("POST", `/orders/${id}/move`, { body, key: newKey() }), { refresh: ORDER_PATHS, onDone });
export const orderHref = (o: { code: string }) => `/ops/orders/${o.code}`;
export const openPrint = (l: string, codes: string[]) => window.open(`/${l}/ops/print?codes=${codes.join(",")}`, "_blank", "noopener");
export const failText = (r: string | null): L => FAIL_REASONS[r as FailReason] ?? { ar: "تعذّر التسليم", en: "Delivery failed" };
export const SEP: L = { ar: "، ", en: ", " };
/** The comma of the page language, between two pieces of content. */
export const Sep = () => { const { t } = useL(); return <>{t(SEP)}</>; };
export const City = ({ o }: { o: { cityAr: string; cityEn: string } }) => { const { l } = useL(); return <>{l === "en" ? o.cityEn : o.cityAr}</>; };
export const orderCols: Col<OrderDTO>[] = [
  { id: "code", head: { ar: "الشحنة", en: "Order" }, cell: (o) => <div className="min-w-0"><span className="flex items-center gap-2"><Link href={orderHref(o)} className="hover:text-carbon"><Code>{o.code}</Code></Link><Demo on={o.isDemo} /></span><div className="mt-0.5 space-y-0.5 sm:hidden"><StatusMark status={o.status} /><div className="text-muted">{o.merchantName} · <City o={o} /></div></div></div> },
  { id: "status", head: { ar: "الحالة", en: "Status" }, from: "sm", cell: (o) => <StatusMark status={o.status} /> },
  { id: "merchant", head: { ar: "التاجر", en: "Merchant" }, from: "sm", sort: (o) => o.merchantName, cell: (o) => <Link href={`/ops/merchants/${o.merchantId}`} className="hover:text-carbon">{o.merchantName}</Link> },
  { id: "to", head: { ar: "المستلم", en: "Recipient" }, from: "lg", sort: (o) => o.recipientName, cell: (o) => <div><div>{o.recipientName}</div><div className="text-[.9rem] text-muted"><City o={o} /></div></div> },
  { id: "driver", head: { ar: "السائق", en: "Driver" }, from: "lg", sort: (o) => o.driverName ?? "", cell: (o) => o.driverId ? <Link href={`/ops/drivers/${o.driverId}`} className="whitespace-nowrap hover:text-carbon">{cleanName(o.driverName ?? "")}</Link> : <Mark tone="idle"><DriverNone /></Mark> },
  { id: "cod", head: { ar: "التحصيل", en: "Collect" }, end: true, sort: (o) => o.codMinor, cell: (o) => o.codMinor ? <Money minor={o.codMinor} currency={o.currency} /> : <span className="text-muted">—</span> },
  { id: "margin", head: { ar: "هامش دفّة", en: "Margin" }, from: "xl", end: true, sort: (o) => o.marginMinor ?? 0, cell: (o) => <Money minor={o.marginMinor ?? 0} currency={o.currency} className={o.belowMinimum ? "font-semibold text-warn" : ""} /> },
  { id: "at", head: { ar: "أُنشئت", en: "Created" }, from: "md", sort: (o) => new Date(o.createdAt).getTime(), cell: (o) => <span className="whitespace-nowrap text-muted"><Ago at={o.createdAt} country={o.country} /></span> },
];
const DriverNone = () => { const { t } = useL(); return <>{t({ ar: "بلا سائق", en: "None yet" })}</>; };
export const shortCols = orderCols.filter((c) => !["to", "margin", "merchant"].includes(c.id));
export const bpsPct = (b: number) => `${(b / 100).toLocaleString("en-US", { maximumFractionDigits: 1 })}%`;
