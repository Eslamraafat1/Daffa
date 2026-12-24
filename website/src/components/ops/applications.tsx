"use client";
import { useEffect, useRef, useState } from "react";
import { DOC_TYPES } from "@/contract";
import { api, useAct, useApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Ago, Btn, DOC_LABELS, DOC_STATUS, DRIVER_STATUS, Empty, Icon, kg, Load, Ltr, Mark, PageHead, Panel, Rows, Tabs, toast, useFilters, useL, VEHICLE_LABELS } from "../portal";
import { cleanName, COUNTRIES, CountryName, Demo, Tel, Sep } from "./common";
import type { DriverDoc, DriverFull, DriverRow } from "./types";

const VIEWS = ["in_review", "applied", "rejected"] as const, PATHS = ["/ops/drivers"];
type View = (typeof VIEWS)[number];
export const docTone = (s: string | undefined) => (s === "approved" ? "ok" as const : s === "rejected" ? "bad" as const : s === "pending" ? "move" as const : "idle" as const);

/** Documents on the light table, the case file beside them. */
export function Applications() {
  const { t, l } = useL(), [f, setF] = useFilters(["view", "id"] as const), review = useApi<DriverRow[]>("/ops/drivers", { status: "in_review" }), applied = useApi<DriverRow[]>("/ops/drivers", { status: "applied" }), rejected = useApi<DriverRow[]>("/ops/drivers", { status: "rejected" }), by = { in_review: review, applied, rejected };
  const view: View = VIEWS.includes(f.view as View) ? (f.view as View) : review.data && !review.data.length && applied.data?.length ? "applied" : "in_review", q = by[view], id = f.id || null;
  return (
    <>
      <PageHead title={t({ ar: "طلبات الانضمام", en: "Driver applications" })} lead={t({ ar: "راجع المستندات الأربعة، ثم اقبل السائق. ما ترفضه يصل إليه مع ملاحظتك ليعيد رفعه.", en: "Check the four documents, then approve the driver. Anything you refuse goes back with your note so they can upload it again." })} />
      <Tabs label={t({ ar: "الحالة", en: "State" })} value={view} onChange={(v) => setF({ view: v, id: "" })} tabs={VIEWS.map((v) => ({ id: v, label: t(v === "in_review" ? { ar: "جاهزة للمراجعة", en: "Ready to review" } : v === "applied" ? { ar: "مستندات ناقصة", en: "Missing documents" } : { ar: "أُعيدت للتعديل", en: "Sent back" }), count: by[v].data?.length || undefined }))} />
      <Panel flush className="rounded-t-none"><Load q={q}>{(d) => !d.length ? <Empty icon="doc" title={t({ ar: "لا طلبات هنا", en: "Nothing here" })} body={t(view === "in_review" ? { ar: "حين يكمل متقدّم مستنداته الأربعة يظهر هنا ويصلك إشعار.", en: "When an applicant uploads all four documents they appear here and you're notified." } : { ar: "لا أحد في هذه المرحلة الآن.", en: "Nobody is at this stage right now." })} /> :
        <div className="grid md:min-h-[36rem] md:grid-cols-[15rem_minmax(0,1fr)] xl:grid-cols-[19rem_minmax(0,1fr)]">
          <ul className={cn("md:border-e md:border-line", id && "max-md:hidden")}>{d.map((x) => <li key={x.id}><button type="button" onClick={() => setF({ view, id: x.id })} aria-current={id === x.id} className={cn("block w-full border-b border-line px-5 py-3.5 text-start -outline-offset-2 hover:bg-sunk", id === x.id && "bg-sunk shadow-[inset_4px_0_0_var(--yellow)] rtl:shadow-[inset_-4px_0_0_var(--yellow)]")}><span className="flex items-center gap-2 font-semibold"><span className="truncate">{cleanName(x.name)}</span><Demo on={x.isDemo} /></span><span className="mt-0.5 flex items-center gap-2 text-muted">{x.vehicle && <Icon name={VEHICLE_LABELS[x.vehicle].icon} className="size-[1.1rem]" />}{l === "en" ? x.cityEn : x.cityAr}<Sep /><CountryName code={x.country} /></span><span className="mt-1 flex justify-between gap-3 text-[.92rem]"><span>{t({ ar: "المستندات", en: "Documents" })} <bdi dir="ltr">{x.docs}/4</bdi></span><span className="text-muted"><Ago at={x.createdAt} /></span></span></button></li>)}</ul>
          <div className={cn("min-w-0", !id && "max-md:hidden")}>{id ? <Desk key={id} id={id} back={() => setF({ view, id: "" })} /> : <p className="grid h-full place-items-center p-8 text-muted">{t({ ar: "اختر طلبًا لتراجعه.", en: "Pick an application to review." })}</p>}</div>
        </div>}</Load></Panel>
    </>
  );
}
function Desk({ id, back }: { id: string; back: () => void }) { const q = useApi<DriverFull>(`/ops/drivers/${id}`); return <Load q={q} rows={8}>{(d) => <Case d={d} back={back} />}</Load>; }

function Case({ d, back }: { d: DriverFull; back: () => void }) {
  const { t, l } = useL(), [type, setType] = useState<DriverDoc["type"]>(() => d.documents.find((x) => x.status === "pending")?.type ?? d.documents[0]?.type ?? "national_id"), [no, setNo] = useState<"doc" | "all" | null>(null), [note, setNote] = useState(""), box = useRef<HTMLTextAreaElement>(null);
  const doc = d.documents.find((x) => x.type === type), okd = d.documents.filter((x) => x.status === "approved").length, car = d.vehicles[0], final = d.status === "approved" || d.status === "suspended";
  const review = useAct<DriverDoc, { id: string; approve: boolean; note?: string }>(({ id, ...body }) => api("POST", `/ops/documents/${id}/review`, { body }), { refresh: PATHS, onDone: (r) => { setNo(null); setNote(""); toast(t(r.status === "approved" ? { ar: "اعتُمد المستند", en: "Document approved" } : { ar: "طُلب من السائق رفعه من جديد", en: "The driver was asked for a new one" })); const next = d.documents.find((x) => x.id !== r.id && x.status === "pending"); if (next) setType(next.type); } });
  const decide = useAct<unknown, { status: "approved" | "rejected"; note?: string }>((body) => api("POST", `/ops/drivers/${d.id}/status`, { body }), { refresh: [...PATHS, "/ops/board"], onDone: () => { toast(t({ ar: "سُجّل القرار وأُبلغ السائق", en: "Decision saved. The driver has been told." })); back(); } });
  const approve = () => doc && doc.status !== "approved" && review.mutate({ id: doc.id, approve: true }), refuse = () => { setNo("doc"); setTimeout(() => box.current?.focus(), 0); };
  const act = useRef({ approve, refuse }); useEffect(() => { act.current = { approve, refuse }; });
  useEffect(() => {
    if (final) return;
    const on = (e: KeyboardEvent) => { if (e.metaKey || e.ctrlKey || e.altKey || (e.target as HTMLElement).closest("input,textarea,select,dialog")) return; const n = Number(e.key); if (n >= 1 && n <= 4) setType(DOC_TYPES[n - 1]!); else if (e.code === "KeyA") act.current.approve(); else if (e.code === "KeyR") { e.preventDefault(); act.current.refuse(); } };
    window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on);
  }, [final]);
  return (
    <div className="flex h-full flex-col">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-5 py-3"><Btn kind="quiet" className="-ms-3 md:hidden" onClick={back}>{t({ ar: "كل الطلبات", en: "All" })}</Btn><h2 className="font-display text-xl font-bold leading-relaxed">{cleanName(d.name)}</h2><Demo on={d.isDemo} /><Mark tone={d.status === "rejected" ? "bad" : "move"}>{t(DRIVER_STATUS[d.status]!)}</Mark></div>
      <div role="tablist" aria-label={t({ ar: "المستندات", en: "Documents" })} className="grid grid-cols-2 border-b border-line xl:grid-cols-4">{DOC_TYPES.map((k, i) => { const x = d.documents.find((y) => y.type === k), on = k === type; return <button key={k} type="button" role="tab" aria-selected={on} onClick={() => { setType(k); setNo(null); }} className={cn("min-h-16 border-line px-4 py-2 text-start -outline-offset-2 max-xl:odd:border-e max-xl:nth-[n+3]:border-t xl:not-last:border-e", on ? "bg-ink text-bg" : "hover:bg-sunk")}><span className="flex items-baseline justify-between gap-2 font-medium">{t(DOC_LABELS[k])}<kbd className={cn("print text-[1.1rem]", on ? "opacity-70" : "text-muted")}>{i + 1}</kbd></span><span className={cn("text-[.9rem]", on && "[&_*]:text-bg")}><Mark tone={docTone(x?.status)}>{x ? t(DOC_STATUS[x.status]!) : t({ ar: "لم يُرفع", en: "Not uploaded" })}</Mark></span></button>; })}</div>
      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="flex min-w-0 flex-col">
          {doc ? <Viewer key={doc.fileKey} doc={doc} name={t(DOC_LABELS[type])} /> : <div className="grid min-h-72 flex-1 place-items-center bg-sunk p-8 text-center text-muted">{t({ ar: "لم يرفع المتقدّم هذا المستند بعد.", en: "The applicant hasn't uploaded this one yet." })}</div>}
          {doc && !final && <div className="border-t border-line p-4">{doc.note && no !== "doc" && <p className="mb-3 text-muted">{t({ ar: "ملاحظتك السابقة:", en: "Your last note:" })} {doc.note}</p>}
            {no === "doc" ? <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) review.mutate({ id: doc.id, approve: false, note: note.trim() }); }}><Why box={box} value={note} set={setNote} quick={[{ ar: "الصورة غير واضحة، أعد تصويرها في ضوء جيد", en: "The photo is blurred. Take it again in good light." }, { ar: "المستند منتهي الصلاحية", en: "This document has expired." }, { ar: "الاسم لا يطابق الاسم في الحساب", en: "The name doesn't match the account." }]} /><div className="mt-3 flex gap-2"><Btn type="submit" kind="bad" busy={review.isPending} disabled={!note.trim()}>{t({ ar: "أعده إلى السائق", en: "Send it back" })}</Btn><Btn kind="quiet" onClick={() => setNo(null)}>{t({ ar: "تراجع", en: "Go back" })}</Btn></div></form>
              : <div className="flex flex-wrap gap-2.5"><Btn kind={doc.status === "approved" ? "line" : "primary"} icon="check" busy={review.isPending} disabled={doc.status === "approved"} onClick={approve}>{doc.status === "approved" ? t({ ar: "مُعتمد", en: "Approved" }) : t({ ar: "اعتمد المستند", en: "Approve document" })}<kbd className="print ms-1 text-[1.1rem] opacity-70 max-md:hidden">A</kbd></Btn><Btn icon="close" onClick={refuse}>{t({ ar: "اطلب نسخة أخرى", en: "Ask for a new one" })}<kbd className="print ms-1 text-[1.1rem] opacity-70 max-md:hidden">R</kbd></Btn></div>}</div>}
        </div>
        <aside className="space-y-5 border-line p-5 max-lg:border-t lg:border-s">
          <Rows rows={[{ k: t({ ar: "الهاتف", en: "Phone" }), v: <Tel to={d.phone} /> }, { k: t({ ar: "المدينة", en: "City" }), v: l === "en" ? d.cityEn : d.cityAr }, { k: t({ ar: "البلد", en: "Country" }), v: COUNTRIES[d.countryCode] ? t(COUNTRIES[d.countryCode]!) : d.countryCode }, { k: t({ ar: "آخر أرقام الهوية", en: "ID ends in" }), v: d.nationalIdLast4 ? <Ltr>{d.nationalIdLast4}</Ltr> : "—" }, car && { k: t({ ar: "المركبة", en: "Vehicle" }), v: t(VEHICLE_LABELS[car.type]) }, car && { k: t({ ar: "اللوحة", en: "Plate" }), v: <span dir="auto">{car.plate}</span> }, car && { k: t({ ar: "الحمولة", en: "Capacity" }), v: kg(car.capacityKg * 1000, l) }]} />
          {d.reviewNote && <p className="border-s-4 border-warn ps-3">{d.reviewNote}</p>}
          {!final && <div className="border-t-2 border-ink pt-4"><p className="mb-3">{okd === 4 ? t({ ar: "المستندات الأربعة معتمدة.", en: "All four documents are approved." }) : t({ ar: `اعتمدت ${okd} من 4. يُفتح القبول بعد اكتمالها.`, en: `${okd} of 4 approved. You can accept the driver once all are.` })}</p>
            {no === "all" ? <form onSubmit={(e) => { e.preventDefault(); if (note.trim()) decide.mutate({ status: "rejected", note: note.trim() }); }}><Why value={note} set={setNote} quick={[]} /><div className="mt-3 flex flex-wrap gap-2"><Btn type="submit" kind="bad" busy={decide.isPending} disabled={!note.trim()}>{t({ ar: "أعد الطلب", en: "Send back" })}</Btn><Btn kind="quiet" onClick={() => setNo(null)}>{t({ ar: "تراجع", en: "Go back" })}</Btn></div></form>
              : <div className="flex flex-col gap-2"><Btn kind="primary" icon="check" disabled={okd < 4} busy={decide.isPending} onClick={() => decide.mutate({ status: "approved" })}>{t({ ar: "اقبل السائق", en: "Accept the driver" })}</Btn>{d.status !== "rejected" && <Btn kind="quiet" className="text-bad" onClick={() => { setNote(""); setNo("all"); }}>{t({ ar: "أعد الطلب كله للتعديل", en: "Send the whole application back" })}</Btn>}</div>}</div>}
        </aside>
      </div>
    </div>
  );
}
function Why({ value, set, quick, box }: { value: string; set: (v: string) => void; quick: { ar: string; en: string }[]; box?: React.RefObject<HTMLTextAreaElement | null> }) {
  const { t } = useL();
  return <><label className="block font-medium">{t({ ar: "ماذا يصلح السائق؟", en: "What should the driver fix?" })}<textarea ref={box} rows={2} maxLength={300} value={value} onChange={(e) => set(e.target.value)} className="field mt-1.5 font-normal" /></label>{quick.length > 0 && <div className="mt-2 flex flex-wrap gap-2">{quick.map((q) => <button key={q.en} type="button" onClick={() => set(t(q))} className="min-h-10 border border-line px-3 text-start text-[.93rem] hover:border-ink">{t(q)}</button>)}</div>}</>;
}
/** The type of file is only known once it arrives, so a file that isn't a picture falls back to opening on its own. */
function Viewer({ doc, name }: { doc: DriverDoc; name: string }) {
  const { t } = useL(), url = `/api/v1/files/${doc.fileKey}`, [bad, setBad] = useState(/\.pdf$/i.test(doc.fileKey)), [big, setBig] = useState(false), [turn, setTurn] = useState(0);
  if (bad) return <div className="grid min-h-72 flex-1 place-items-center gap-3 bg-sunk p-8 text-center"><div><p className="mb-3 text-muted">{t({ ar: "هذا المستند ملف PDF أو لا يمكن عرضه هنا.", en: "This is a PDF, or it can't be shown here." })}</p><a href={url} target="_blank" rel="noopener" className="btn btn-line btn-sm">{t({ ar: "افتح الملف في نافذة", en: "Open the file" })}</a></div></div>;
  return <figure className="flex flex-1 flex-col bg-sunk"><div className="grid h-[22rem] flex-1 place-items-center overflow-auto p-4 lg:h-[27rem]" tabIndex={0} role="group" aria-label={name}><img src={url} alt={name} onError={() => setBad(true)} onClick={() => setBig(!big)} style={{ rotate: `${turn}deg` }} className={cn("cursor-zoom-in transition-[rotate]", big ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full object-contain")} /></div><figcaption className="flex flex-wrap items-center gap-2 px-4 pb-3 text-[.93rem] text-muted"><span className="me-auto">{t({ ar: "رُفع", en: "Uploaded" })} <Ago at={doc.createdAt} /></span><Btn kind="quiet" icon="returns" onClick={() => setTurn(turn + 90)}>{t({ ar: "أدر", en: "Rotate" })}</Btn><Btn kind="quiet" icon="search" onClick={() => setBig(!big)}>{big ? t({ ar: "كامل الصورة", en: "Fit" }) : t({ ar: "كبّر", en: "Zoom" })}</Btn></figcaption></figure>;
}
