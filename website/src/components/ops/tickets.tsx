"use client";
import { useEffect, useRef, useState } from "react";
import { api, useAct, useApi, type TicketFull, type TicketRow } from "@/lib/api";
import { cn, type L } from "@/lib/cn";
import { Link } from "@/i18n/routing";
import { Ago, Btn, Code, Empty, fmtDate, Load, Mark, PageHead, Panel, ROLE_LABELS, Tabs, toast, useFilters, useL } from "../portal";
import { cleanName, Sep } from "./common";

const SAYS: Record<TicketRow["status"], L & { tone: "warn" | "idle" | "ok" }> = { open: { ar: "ينتظر ردّنا", en: "Needs our reply", tone: "warn" }, waiting: { ar: "رددنا وننتظره", en: "Waiting for them", tone: "idle" }, closed: { ar: "مغلقة", en: "Closed", tone: "ok" } };
const VIEWS = ["open", "waiting", "closed"] as const, who = (role: string) => (role === "driver" ? "yellow" : "pink");
export function Tickets() {
  const { t } = useL(), [f, setF] = useFilters(["view", "t"] as const), q = useApi<TicketRow[]>("/tickets"), row = q.data?.find((x) => x.id === f.t), view = VIEWS.includes(f.view as never) ? (f.view as (typeof VIEWS)[number]) : (row?.status ?? "open"), id = f.t || null;
  return (
    <>
      <PageHead title={t({ ar: "الدعم", en: "Support" })} lead={t({ ar: "محادثات التجّار والسائقين. ردّك يصل إليهم في الإشعارات.", en: "Conversations with merchants and drivers. Your reply reaches them as a notification." })} />
      <Tabs label={t({ ar: "الحالة", en: "State" })} value={view} onChange={(v) => setF({ view: v, t: "" })} tabs={VIEWS.map((v) => ({ id: v, label: t(SAYS[v]), count: q.data?.filter((x) => x.status === v).length || undefined }))} />
      <Panel flush className="rounded-t-none"><Load q={q}>{(all) => { const d = all.filter((x) => x.status === view || x.id === id); return !d.length ? <Empty icon="chat" title={t(view === "open" ? { ar: "لا أحد ينتظر ردًّا", en: "Nobody is waiting for a reply" } : { ar: "لا محادثات هنا", en: "No conversations here" })} /> : <div className="grid grid-cols-[minmax(0,1fr)] md:min-h-[34rem] md:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[22rem_minmax(0,1fr)]">
        <ul className={cn("md:border-e md:border-line", id && "max-md:hidden")}>{d.map((x) => <li key={x.id}><button type="button" onClick={() => setF({ view, t: x.id })} aria-current={id === x.id} className={cn("block w-full border-b border-line px-5 py-3.5 text-start -outline-offset-2 hover:bg-sunk", id === x.id && "bg-sunk shadow-[inset_4px_0_0_var(--carbon)] rtl:shadow-[inset_-4px_0_0_var(--carbon)]")}><span className="flex items-center gap-2 text-[.93rem]"><span aria-hidden="true" className={cn("size-3 shrink-0", who(x.role) === "yellow" ? "bg-yellow" : "bg-pink")} /><span className="min-w-0 flex-1 truncate">{cleanName(x.userName)}</span><span className="shrink-0 text-muted"><Ago at={x.updatedAt} /></span></span><span dir="auto" className="mt-0.5 block truncate text-start font-semibold">{x.subject}</span><span dir="auto" className="block truncate text-muted">{x.last}</span></button></li>)}</ul>
        <div className={cn("min-w-0", !id && "max-md:hidden")}>{id ? <Thread key={id} id={id} row={row} back={() => setF({ view, t: "" })} /> : <p className="grid h-full place-items-center p-8 text-muted">{t({ ar: "اختر محادثة لترد عليها.", en: "Pick a conversation to answer it." })}</p>}</div>
      </div>; }}</Load></Panel>
    </>
  );
}
function Thread({ id, row, back }: { id: string; row?: TicketRow; back: () => void }) {
  const { t, l } = useL(), q = useApi<TicketFull>(`/tickets/${id}`), [body, setBody] = useState(""), end = useRef<HTMLDivElement>(null), n = q.data?.messages.length;
  const send = useAct((b: string) => api("POST", `/tickets/${id}/messages`, { body: { body: b } }), { refresh: ["/tickets"], onDone: () => { setBody(""); toast(t({ ar: "أُرسل الرد", en: "Reply sent" })); } }), close = useAct(() => api("POST", `/tickets/${id}/close`), { refresh: ["/tickets"], onDone: () => { toast(t({ ar: "أُغلقت المحادثة", en: "Conversation closed" })); back(); } }), go = () => { if (body.trim() && !send.isPending) send.mutate(body.trim()); };
  useEffect(() => { const b = end.current?.parentElement; if (b) b.scrollTop = b.scrollHeight; }, [n]);
  return <Load q={q}>{(d) => <div className="flex h-full flex-col">
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-5 py-3"><Btn kind="quiet" className="-ms-3 md:hidden" onClick={back}>{t({ ar: "كل المحادثات", en: "All" })}</Btn><div className="min-w-0 flex-1 basis-52"><h2 className="font-semibold">{d.subject}</h2>{row && <p className="flex flex-wrap items-center gap-x-3 text-[.93rem] text-muted"><bdi>{cleanName(row.userName)}</bdi><Sep />{t(ROLE_LABELS[row.role as keyof typeof ROLE_LABELS] ?? { ar: row.role, en: row.role })}{row.orderCode && <Link href={`/ops/orders/${row.orderCode}`} className="link"><Code>{row.orderCode}</Code></Link>}</p>}</div><Mark tone={SAYS[d.status].tone}>{t(SAYS[d.status])}</Mark>{d.status !== "closed" && <Btn kind="quiet" icon="check" busy={close.isPending} onClick={() => close.mutate()}>{t({ ar: "أغلقها", en: "Close" })}</Btn>}</div>
    <div className="max-h-[50svh] flex-1 space-y-4 overflow-y-auto p-5" role="log" tabIndex={0} aria-label={t({ ar: "الرسائل", en: "Messages" })}>{d.messages.map((m) => <div key={m.id} className={cn("w-fit max-w-[min(88%,38rem)] rounded-sheet px-4 py-2.5", m.fromOps ? "copy-carbon ms-auto" : row && who(row.role) === "yellow" ? "copy-yellow" : "copy-pink")}><div className="text-[.88rem] text-muted">{m.fromOps ? t({ ar: "دفّة", en: "Daffa" }) : cleanName(row?.userName ?? "")} · {fmtDate(m.at, l)}</div><p dir="auto" className="whitespace-pre-wrap break-words">{m.body}</p></div>)}<div ref={end} /></div>
    <form className="border-t border-line p-4" onSubmit={(e) => { e.preventDefault(); go(); }}><label><span className="sr-only">{t({ ar: "ردك", en: "Your reply" })}</span><textarea rows={3} dir="auto" maxLength={3000} value={body} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); } }} placeholder={t(d.status === "closed" ? { ar: "الرد يفتح المحادثة من جديد", en: "Replying reopens the conversation" } : { ar: "اكتب ردك", en: "Write your reply" })} className="field resize-y" /></label><div className="mt-3 flex items-center gap-4"><Btn type="submit" kind="primary" icon="arrow" busy={send.isPending} disabled={!body.trim()}>{t({ ar: "أرسل الرد", en: "Send reply" })}</Btn><kbd className="text-[.92rem] text-muted max-md:hidden"><bdi dir="ltr">Ctrl + Enter</bdi></kbd></div></form>
  </div>}</Load>;
}
