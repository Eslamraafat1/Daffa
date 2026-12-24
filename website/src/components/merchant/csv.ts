import { BULK_COLUMNS } from "@/contract";
/** Same rules as the server reader: quotes, escaped quotes, CRLF, BOM, comma or semicolon. */
export function parseCsv(text: string): string[][] {
  const t = text.replace(/^\uFEFF/, ""), first = t.slice(0, t.search(/\r?\n|$/)), sep = first.includes("\t") ? "\t" : (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : ",", rows: string[][] = []; let row: string[] = [], cell = "", q = false;
  for (let i = 0; i < t.length; i++) { const c = t[i]!; if (q) { if (c === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; } else if (c === '"') q = true; else if (c === sep) { row.push(cell); cell = ""; } else if (c === "\n") { row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = ""; } else cell += c; }
  if (cell || row.length) { row.push(cell.replace(/\r$/, "")); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
const esc = (v: string) => (/[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
/** Only Saudi stores see the national address column, next to the address it belongs to. */
export const columnsFor = (country?: string) => { const rest = BULK_COLUMNS.filter((c) => c !== "national_address"); return country === "SA" ? [...rest.slice(0, 4), "national_address" as const, ...rest.slice(4)] : rest; };
export type Row = Record<(typeof BULK_COLUMNS)[number], string>;
export const toCsv = (rows: Row[], cols: readonly (keyof Row)[] = BULK_COLUMNS) => [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c] ?? "")).join(","))].join("\r\n");
/** Arabic headers are accepted too, because that is what people type in their own sheets. */
const ALIAS: Record<string, (typeof BULK_COLUMNS)[number]> = { "اسم المستلم": "recipient_name", "المستلم": "recipient_name", "الجوال": "recipient_phone", "الهاتف": "recipient_phone", "المدينة": "city", "العنوان": "address", "العنوان الوطني": "national_address", "العنوان الوطني المختصر": "national_address", "المحتوى": "contents", "الوزن": "weight_kg", "التحصيل": "cod", "الخدمة": "service", "المرجع": "reference", "ملاحظات": "notes" };
export function readRows(text: string): { rows: Row[]; missing: string[] } {
  const all = parseCsv(text), head = (all.shift() ?? []).map((h) => ALIAS[h.trim()] ?? h.trim().toLowerCase()), missing = ["recipient_name", "recipient_phone", "city", "address", "contents", "weight_kg"].filter((c) => !head.includes(c));
  return { missing, rows: all.map((r) => Object.fromEntries(BULK_COLUMNS.map((c) => [c, (r[head.indexOf(c)] ?? "").trim()])) as Row) };
}
