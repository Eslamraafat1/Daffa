"use client";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createColumnHelper, createSortedRowModel, rowSelectionFeature, rowSortingFeature, tableFeatures, useTable, type RowSelectionState, type SortingState } from "@tanstack/react-table";
import { useSearchParams } from "next/navigation";
import { usePathname, useRouter } from "@/i18n/routing";
import { cn, type L } from "@/lib/cn";
import { Icon } from "../ui/icons";
import { Btn, Confirm, Empty, ErrorState, IconBtn, Loading, Modal, Tabs } from "./bits";
import { useL } from "./provider";

/* ---------- filters live in the URL, so a view can be shared and the back button works ---------- */
export function useFilters<K extends string>(keys: readonly K[]): [Record<K, string>, (patch: Partial<Record<K, string>>, replaceAll?: boolean) => void] {
  const sp = useSearchParams(), router = useRouter(), path = usePathname(), joined = keys.join();
  const value = useMemo(() => Object.fromEntries(joined.split(",").map((k) => [k, sp.get(k) ?? ""])) as Record<K, string>, [sp, joined]);
  const set = useCallback((patch: Partial<Record<K, string>>, all = false) => { const q = new URLSearchParams(all ? "" : window.location.search); for (const [k, v] of Object.entries(patch) as [string, string][]) if (v) q.set(k, v); else q.delete(k); router.replace(`${path}${q.size ? `?${q}` : ""}`, { scroll: false }); }, [router, path]);
  return [value, set];
}
export type View = { id: string; label: string; filters: Record<string, string> };
/** Built-in views plus the person's own, kept on this device. */
export function useSavedViews(key: string) {
  const k = `daffa-views-${key}`, [mine, set] = useState<View[]>([]);
  useEffect(() => { try { set(JSON.parse(localStorage.getItem(k) ?? "[]") as View[]); } catch { /* storage blocked or malformed: start clean */ } }, [k]);
  const write = (v: View[]) => { set(v); try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* still works for this visit */ } };
  return { mine, save: (label: string, filters: Record<string, string>) => { const v = { id: `my-${Date.now()}`, label, filters: Object.fromEntries(Object.entries(filters).filter(([, x]) => x)) }; write([...mine, v]); return v; }, remove: (id: string) => write(mine.filter((x) => x.id !== id)) };
}
const same = (a: Record<string, string>, b: Record<string, string>) => [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => (a[k] ?? "") === (b[k] ?? ""));
export function ViewTabs({ storageKey, builtin, filters, onPick, counts }: { storageKey: string; builtin: View[]; filters: Record<string, string>; onPick: (f: Record<string, string>) => void; counts?: Record<string, number> }) {
  const { t } = useL(), v = useSavedViews(storageKey), all = [...builtin, ...v.mine], cur = all.find((x) => same(x.filters, filters)), [naming, setNaming] = useState(false), [name, setName] = useState(""), [del, setDel] = useState(false);
  const save = () => { if (name.trim().length < 2) return; v.save(name.trim(), filters); setNaming(false); setName(""); };
  return <><Tabs label={t({ ar: "العروض", en: "Views" })} value={cur?.id ?? "-custom"} onChange={(id) => { const x = all.find((y) => y.id === id); if (x) onPick(x.filters); }} tabs={[...all.map((x) => ({ id: x.id, label: x.label, count: counts?.[x.id] })), ...(cur ? [] : [{ id: "-custom", label: <span className="italic rtl:not-italic">{t({ ar: "عرض مخصّص", en: "Custom view" })}</span> }])]} end={!cur ? <Btn kind="quiet" icon="plus" onClick={() => setNaming(true)} className="mb-0.5">{t({ ar: "احفظ العرض", en: "Save view" })}</Btn> : cur.id.startsWith("my-") ? <Btn kind="quiet" icon="close" onClick={() => setDel(true)} className="mb-0.5">{t({ ar: "احذف العرض", en: "Delete view" })}</Btn> : null} />
    <Modal open={naming} onClose={() => setNaming(false)} title={t({ ar: "احفظ هذا العرض", en: "Save this view" })} foot={<Btn kind="primary" onClick={save} disabled={name.trim().length < 2}>{t({ ar: "احفظ", en: "Save" })}</Btn>}><label className="block font-medium">{t({ ar: "اسم العرض", en: "View name" })}<input autoFocus className="field mt-1.5" maxLength={30} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") save(); }} /></label><p className="mt-2 text-muted">{t({ ar: "يُحفظ على هذا الجهاز.", en: "Kept on this device." })}</p></Modal>
    <Confirm open={del} onClose={() => setDel(false)} onYes={() => { if (cur) v.remove(cur.id); setDel(false); onPick(builtin[0]?.filters ?? {}); }} title={t({ ar: `حذف «${cur?.label ?? ""}»؟`, en: `Delete “${cur?.label ?? ""}”?` })} body={t({ ar: "يُحذف العرض فقط، ولا تتأثر البيانات.", en: "Only the view goes. Your data stays." })} yes={t({ ar: "احذف العرض", en: "Delete view" })} bad /></>;
}

/* ---------- search box: "/" focuses it ---------- */
export function Search({ value, onChange, label, className }: { value: string; onChange: (v: string) => void; label: string; className?: string }) {
  const [v, set] = useState(value), last = useRef(value), { t } = useL();
  useEffect(() => { if (value !== last.current) { last.current = value; set(value); } }, [value]);
  useEffect(() => { if (v === last.current) return; const id = setTimeout(() => { last.current = v; onChange(v); }, 280); return () => clearTimeout(id); }, [v, onChange]);
  return <div className={cn("relative min-w-0", className)}><Icon name="search" className="pointer-events-none absolute start-3 top-1/2 size-[1.1rem] -translate-y-1/2 text-muted" /><input type="search" data-search aria-label={label} placeholder={label} value={v} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape") { if (v) { e.preventDefault(); set(""); } else e.currentTarget.blur(); } }} className="field field-sm ps-10 pe-9 [&::-webkit-search-cancel-button]:hidden" />{v ? <button type="button" aria-label={t({ ar: "امسح البحث", en: "Clear search" })} onClick={() => set("")} className="absolute end-1 top-1/2 grid size-8 -translate-y-1/2 place-items-center"><Icon name="close" className="size-3.5" /></button> : <kbd aria-hidden="true" className="absolute end-2.5 top-1/2 hidden -translate-y-1/2 border border-line px-1.5 text-[.8rem] leading-5 text-muted lg:block">/</kbd>}</div>;
}
export function Pick({ value, onChange, label, options }: { value: string; onChange: (v: string) => void; label: string; options: { value: string; label: string }[] }) { return <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn("field field-sm w-auto! max-w-full", value && "border-carbon! font-semibold")}><option value="">{label}</option>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>; }

/* ---------- table ---------- */
export type Col<T> = {
  id: string; head: L; cell: (row: T) => ReactNode; /** Makes the column sortable. */ sort?: (row: T) => string | number; end?: boolean;
  /** Column appears from this width up. Put what phones need inside the first column. */ from?: "sm" | "md" | "lg" | "xl"; className?: string;
};
const FROM = { sm: "hidden sm:table-cell", md: "hidden md:table-cell", lg: "hidden lg:table-cell", xl: "hidden xl:table-cell" };
const features = tableFeatures({ rowSortingFeature, rowSelectionFeature, sortedRowModel: createSortedRowModel() });
export type DataTableProps<T> = {
  rows: T[] | undefined; cols: Col<T>[]; rowId: (r: T) => string; label: string; error?: unknown; retry?: () => void;
  /** Enter, click or tap on a row. */ onOpen?: (r: T) => void; empty?: ReactNode;
  /** Turns on checkboxes. Rendered in the action bar with the chosen rows. */ bulk?: (rows: T[], clear: () => void) => ReactNode;
  more?: { has: boolean; busy: boolean; load: () => void }; /** Hotkeys go to one table per page. */ keys?: boolean; maxH?: string; foot?: ReactNode;
};
export function DataTable<T extends object>({ rows, cols, rowId, label, error, retry, onOpen, empty, bulk, more, keys = true, maxH, foot }: DataTableProps<T>) {
  const { t, l } = useL(), [sorting, setSorting] = useState<SortingState>([]), [rowSelection, setRowSelection] = useState<RowSelectionState>({}), [cur, setCur] = useState(-1), box = useRef<HTMLDivElement>(null);
  const columns = useMemo(() => { const h = createColumnHelper<typeof features, T>(); return h.columns(cols.map((c) => c.sort ? h.accessor((r: T) => c.sort!(r), { id: c.id, enableSorting: true, sortFn: (a, b, id) => { const x = a.getValue<string | number>(id), y = b.getValue<string | number>(id); return typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), l); } }) : h.display({ id: c.id }))); }, [cols, l]);
  const data = useMemo(() => rows ?? [], [rows]);
  const table = useTable({ features, columns, data, getRowId: rowId, state: { sorting, rowSelection }, onSortingChange: setSorting, onRowSelectionChange: setRowSelection, enableRowSelection: !!bulk });
  const list = table.getRowModel().rows, chosen = list.filter((r) => rowSelection[r.id]).map((r) => r.original), clear = () => setRowSelection({});
  // One listener for the life of the table; it always reads the latest rows.
  const live = useRef({ list, cur, onOpen, more, bulk }); useEffect(() => { live.current = { list, cur, onOpen, more, bulk }; });
  useEffect(() => {
    if (!keys) return;
    const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement, s = live.current; if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) && !el.classList.contains("ck")) return;
      const move = (n: number) => { e.preventDefault(); const i = Math.max(0, Math.min(s.list.length - 1, n)); setCur(i); box.current?.querySelector(`[data-i="${i}"]`)?.scrollIntoView({ block: "nearest" }); if (i >= s.list.length - 3 && s.more?.has && !s.more.busy) s.more.load(); };
      if (e.code === "KeyJ") move(s.cur + 1); else if (e.code === "KeyK") move(s.cur - 1);
      else if (e.key === "Enter" && s.cur >= 0 && !/^(A|BUTTON)$/.test(el.tagName)) { const r = s.list[s.cur]; if (r) { e.preventDefault(); s.onOpen?.(r.original); } }
      else if (e.code === "KeyX" && s.bulk && s.cur >= 0) { const id = s.list[s.cur]?.id; if (id) setRowSelection((o) => { const n = { ...o }; if (n[id]) delete n[id]; else n[id] = true; return n; }); }
    };
    addEventListener("keydown", f); return () => removeEventListener("keydown", f);
  }, [keys]);
  if (error && !rows) return <ErrorState error={error} retry={retry} />;
  if (!rows) return <Loading rows={8} />;
  if (!rows.length) return <>{empty ?? <Empty title={t({ ar: "لا شيء هنا بعد", en: "Nothing here yet" })} />}</>;
  const allOn = list.length > 0 && chosen.length === list.length;
  return (
    <div>
      {bulk && chosen.length > 0 && <div className="sticky top-0 z-10 flex flex-wrap items-center gap-2.5 bg-ink px-4 py-2 text-bg motion:animate-[p-in_.18s_ease-out] [&_.btn]:text-bg [&_.btn-line]:shadow-[inset_0_0_0_1.5px_currentColor] [&_.btn:hover]:bg-bg [&_.btn:hover]:text-ink"><span className="me-auto font-medium">{t({ ar: "محدَّد:", en: "Selected:" })} <span className="font-semibold tabular-nums">{chosen.length}</span></span>{bulk(chosen, clear)}<IconBtn icon="close" label={t({ ar: "ألغِ التحديد", en: "Clear selection" })} onClick={clear} className="hover:bg-bg hover:text-ink" /></div>}
      <div ref={box} className="overflow-x-auto" style={maxH ? { maxHeight: maxH, overflowY: "auto" } : undefined}>
        <table className="dt" aria-label={label}>
          <thead>{table.getHeaderGroups().map((g) => <tr key={g.id}>{bulk && <th className="w-11 pe-0!"><input type="checkbox" className="ck" aria-label={t({ ar: "حدّد كل المعروض", en: "Select everything shown" })} checked={allOn} ref={(e) => { if (e) e.indeterminate = chosen.length > 0 && !allOn; }} onChange={() => setRowSelection(allOn ? {} : Object.fromEntries(list.map((r) => [r.id, true])))} /></th>}{g.headers.map((h) => { const c = cols.find((x) => x.id === h.column.id)!, dir = c.sort ? h.column.getIsSorted() : false; return <th key={h.id} scope="col" aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : undefined} className={cn(c.from && FROM[c.from], c.end && "num", c.className)}>{c.sort ? <button type="button" onClick={h.column.getToggleSortingHandler()} className="inline-flex min-h-7 items-center gap-1 hover:text-ink">{t(c.head)}<Icon name={dir === "asc" ? "up" : "down"} className={cn("size-3", !dir && "opacity-25")} /></button> : t(c.head)}</th>; })}</tr>)}</thead>
          <tbody>{list.map((r, i) => <tr key={r.id} data-i={i} data-go={onOpen ? "" : undefined} data-cur={i === cur} data-sel={!!rowSelection[r.id]} onClick={(e) => { if (!onOpen || (e.target as HTMLElement).closest("a,button,input,select,label") || getSelection()?.toString()) return; setCur(i); onOpen(r.original); }}>{bulk && <td className="w-11 pe-0!"><input type="checkbox" className="ck" aria-label={t({ ar: "حدّد الصف", en: "Select row" })} checked={!!rowSelection[r.id]} onClick={r.getToggleSelectedHandler()} onChange={() => undefined} /></td>}{cols.map((c) => <td key={c.id} className={cn(c.from && FROM[c.from], c.end && "num", c.className)}>{c.cell(r.original)}</td>)}</tr>)}</tbody>
          {foot}
        </table>
      </div>
      {more?.has && <div className="flex flex-wrap items-center gap-4 px-4 py-4"><Btn busy={more.busy} onClick={more.load}>{t({ ar: "اعرض المزيد", en: "Load more" })}</Btn>{sorting.length > 0 && <span className="text-muted">{t({ ar: "الترتيب يشمل الصفوف المعروضة فقط.", en: "Sorting covers only the rows loaded so far." })}</span>}</div>}
    </div>
  );
}
