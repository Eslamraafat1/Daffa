import type { Currency, OrderDTO, Service } from "@/contract";
import { CURRENCIES } from "@/contract";
import { formatMoney } from "@/contract/money";
import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";
import { Mark } from "../brand/logo";
import type { Codes } from "./codes";
import { fmtDate, phone } from "./format";
import { SERVICE_LABELS } from "./labels";
import "./waybill.css";

/** Missing values print as blank lines, so the same document serves as the live preview while an order is typed. */
export type WaybillData = Partial<Pick<OrderDTO, "code" | "merchantName" | "recipientName" | "recipientPhone" | "cityAr" | "cityEn" | "addressLine" | "landmark" | "nationalAddress" | "pickupLine" | "pickupPhone" | "pickupLabel" | "contents" | "weightG" | "reference" | "notes" | "createdAt" | "country">> & { service?: Service; currency: Currency; codMinor: number };
/** A6, bilingual, black on white so it survives a thermal printer. Sized in em: set the font size to scale the whole sheet (3.1mm prints true A6). */
export function Waybill({ o, codes, className, live }: { o: WaybillData; codes?: Codes | null; className?: string; /** Preview while typing: no codes yet. */ live?: boolean }) {
  const line = <span className="wb-blank" aria-hidden="true" />, s = o.service ? SERVICE_LABELS[o.service] : null;
  return (
    <article className={cn("wb", className)} dir="rtl" lang="ar" aria-label={`${live ? "معاينة " : ""}بوليصة الشحن ${o.code ?? ""}`}>
      <header className="wb-head"><Mark className="wb-mark" /><b className="wb-brand">{brand.name.ar}<i lang="en" dir="ltr">{brand.name.en}</i></b><span className="wb-svc">{s ? <>{s.ar}<i lang="en" dir="ltr">{s.en}</i></> : null}</span></header>
      <div className="wb-code">{codes ? <span className="wb-bar" role="img" aria-label={`باركود ${o.code}`} dangerouslySetInnerHTML={{ __html: codes.bar }} /> : <span className="wb-bar wb-ghost" aria-hidden="true">{Array.from({ length: 58 }, (_, i) => <span key={i} style={{ flexGrow: 1 + ((i * 7) % 3), opacity: i % 2 }} />)}</span>}<bdi dir="ltr" className="wb-num">{o.code ?? "DF ———"}</bdi></div>
      <section className="wb-to"><h3>إلى <i lang="en" dir="ltr">Deliver to</i></h3><p className="wb-name"><bdi>{o.recipientName || line}</bdi></p><p className="wb-phone"><bdi dir="ltr">{o.recipientPhone ? phone(o.recipientPhone) : line}</bdi></p><p className="wb-addr"><b>{o.cityAr ? <>{o.cityAr} <i lang="en" dir="ltr">{o.cityEn}</i></> : line}</b><br /><bdi>{o.addressLine || line}</bdi>{o.landmark && <><br />علامة مميزة: <bdi>{o.landmark}</bdi></>}{o.nationalAddress && <><br />العنوان الوطني <i lang="en" dir="ltr">National address</i> <bdi dir="ltr"><b>{o.nationalAddress}</b></bdi></>}</p></section>
      <section className="wb-from"><h3>من <i lang="en" dir="ltr">From</i></h3><p><b><bdi>{o.merchantName}</bdi></b> <bdi dir="ltr">{phone(o.pickupPhone)}</bdi><br /><bdi>{o.pickupLine}</bdi></p></section>
      <dl className="wb-grid"><div><dt>المحتوى <i lang="en" dir="ltr">Contents</i></dt><dd>{o.contents || line}</dd></div><div><dt>الوزن <i lang="en" dir="ltr">Weight</i></dt><dd><bdi dir="ltr">{o.weightG ? `${o.weightG / 1000} kg` : "—"}</bdi></dd></div><div><dt>المرجع <i lang="en" dir="ltr">Ref</i></dt><dd><bdi>{o.reference || "—"}</bdi></dd></div></dl>
      <footer className="wb-foot">
        <div className={cn("wb-cod", o.codMinor > 0 && "wb-cod-on")}><span>{o.codMinor > 0 ? <>المطلوب تحصيله <i lang="en" dir="ltr">Collect cash</i></> : <>لا يوجد تحصيل <i lang="en" dir="ltr">Nothing to collect</i></>}</span>{o.codMinor > 0 && <strong><bdi dir="ltr">{formatMoney(o.codMinor, o.currency, "ar", { symbol: false })}</bdi> <small>{CURRENCIES[o.currency].ar} <i lang="en" dir="ltr">{o.currency}</i></small></strong>}{o.notes && <em>{o.notes}</em>}</div>
        <div className="wb-qr">{codes ? <span role="img" aria-label="رمز QR لصفحة التتبع" dangerouslySetInnerHTML={{ __html: codes.qr }} /> : <span className="wb-qr-ghost" aria-hidden="true" />}<small>تتبّع <i lang="en" dir="ltr">Track</i></small></div>
      </footer>
      {o.createdAt && <p className="wb-date">{fmtDate(o.createdAt, "ar", "full", o.country)}</p>}
    </article>
  );
}
