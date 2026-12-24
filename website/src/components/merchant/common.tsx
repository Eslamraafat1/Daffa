"use client";
import type { OrderDTO } from "@/contract";
import { api, newKey, useAct } from "@/lib/api";
import { Link } from "@/i18n/routing";
import { Ago, Code, Ltr, Money, phone, StatusMark, useL, type Col } from "../portal";

export const REFRESH = ["/orders", "/merchant/overview", "/merchant/wallet", "/notifications"];
export const useMove = (onDone?: (o: OrderDTO) => void) => useAct<OrderDTO, { id: string; to: OrderDTO["status"]; note?: string; nationalAddress?: string }>(({ id, ...body }) => api("POST", `/orders/${id}/move`, { body, key: newKey() }), { refresh: REFRESH, onDone });
export const hrefOf = (o: Pick<OrderDTO, "code">) => `/merchant/orders/${o.code}`;
/** Opens print pages in their own tab so the list underneath keeps its place. */
export const openPrint = (l: string, codes: string[]) => window.open(`/${l}/merchant/print?codes=${codes.join(",")}`, "_blank", "noopener");
export const CityName = ({ o }: { o: Pick<OrderDTO, "cityAr" | "cityEn"> }) => { const { l } = useL(); return <>{l === "en" ? o.cityEn : o.cityAr}</>; };
export const Comma = () => <>{useL().l === "en" ? ", " : "، "}</>;
/** The first column carries status and recipient on a phone, where the other columns are hidden. */
export const orderCols: Col<OrderDTO>[] = [
  { id: "code", head: { ar: "الشحنة", en: "Order" }, cell: (o) => <div className="min-w-0"><Link href={hrefOf(o)} className="hover:text-carbon"><Code>{o.code}</Code></Link><div className="mt-0.5 space-y-0.5 sm:hidden"><StatusMark status={o.status} /><div className="text-muted">{o.recipientName}<Comma /><CityName o={o} /></div></div></div> },
  { id: "status", head: { ar: "الحالة", en: "Status" }, from: "sm", cell: (o) => <StatusMark status={o.status} /> },
  { id: "to", head: { ar: "المستلم", en: "Recipient" }, from: "sm", sort: (o) => o.recipientName, cell: (o) => <div className="min-w-0"><div className="font-medium">{o.recipientName}</div><div className="text-[.9rem] text-muted"><CityName o={o} /><span className="max-xl:hidden"> · <Ltr className="whitespace-nowrap">{phone(o.recipientPhone)}</Ltr></span></div></div> },
  { id: "ref", head: { ar: "مرجعك", en: "Your ref" }, from: "xl", cell: (o) => <Ltr className="text-muted">{o.reference ?? "—"}</Ltr> },
  { id: "cod", head: { ar: "التحصيل", en: "Collect" }, end: true, sort: (o) => o.codMinor, cell: (o) => o.codMinor ? <Money minor={o.codMinor} currency={o.currency} className="font-semibold" /> : <span className="text-muted">—</span> },
  { id: "price", head: { ar: "سعر الشحن", en: "Shipping" }, from: "lg", end: true, sort: (o) => o.priceMinor, cell: (o) => <Money minor={o.priceMinor} currency={o.currency} /> },
  { id: "at", head: { ar: "أُنشئت", en: "Created" }, from: "md", sort: (o) => new Date(o.createdAt).getTime(), cell: (o) => <span className="whitespace-nowrap text-muted"><Ago at={o.createdAt} country={o.country} /></span> },
];
/** For narrow panels: no phone, reference or price. */
export const shortCols: Col<OrderDTO>[] = orderCols.filter((c) => !["ref", "price"].includes(c.id)).map((c) => c.id === "to" ? { ...c, cell: (o) => <div><div className="font-medium">{o.recipientName}</div><div className="text-[.9rem] text-muted"><CityName o={o} /></div></div> } : c);
