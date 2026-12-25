"use client";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type UseQueryOptions } from "@tanstack/react-query";
import type { ApiError, Currency, OrderDTO, Page } from "@/contract";
import { NATIONAL_ADDRESS_ERROR } from "@/contract/money";
import type { L } from "./cn";

/** What every failed call throws. `code` is stable; the English server text is only a fallback. */
export class ApiFail extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fields: Record<string, string> = {}, readonly requestId?: string) { super(message); }
}
type Query = Record<string, string | number | boolean | null | undefined>;
export type Method = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
export type CallOpts = { query?: Query; body?: unknown; /** Idempotency-Key: reuse it when the same action is retried. */ key?: string; signal?: AbortSignal; raw?: BodyInit };
export const newKey = () => crypto.randomUUID();

export async function api<T>(method: Method, path: string, o: CallOpts = {}): Promise<T> {
  const q = new URLSearchParams(); for (const [k, v] of Object.entries(o.query ?? {})) if (v !== undefined && v !== null && v !== "") q.set(k, String(v));
  let r: Response;
  try {
    r = await fetch(`/api/v1${path}${q.size ? `?${q}` : ""}`, { method, signal: o.signal, credentials: "same-origin", headers: { ...(o.body !== undefined ? { "content-type": "application/json" } : {}), ...(o.key ? { "idempotency-key": o.key } : {}) }, body: o.raw ?? (o.body !== undefined ? JSON.stringify(o.body) : undefined) });
  } catch (e) { if (e instanceof DOMException && e.name === "AbortError") throw e; throw new ApiFail(0, "network", "Network unreachable"); }
  const data: unknown = r.status === 204 ? null : await r.json().catch(() => null);
  if (r.ok) return data as T;
  const e = (data as ApiError | null)?.error;
  if (r.status === 401 && typeof window !== "undefined") window.dispatchEvent(new Event("daffa:signed-out"));
  throw new ApiFail(r.status, e?.code ?? "internal", e?.message ?? r.statusText, e?.fields, e?.requestId);
}

/* ---------- errors in human words ---------- */
const CODES: Record<string, L> = {
  network: { ar: "لا يوجد اتصال. تحقّق من الشبكة ثم أعد المحاولة.", en: "You're offline. Check your connection and try again." },
  unauthenticated: { ar: "انتهت جلستك. سجّل الدخول من جديد.", en: "Your session ended. Sign in again." },
  forbidden: { ar: "حسابك لا يملك صلاحية هذا الإجراء.", en: "Your account isn't allowed to do this." },
  not_found: { ar: "لم نجد ما تبحث عنه. ربما حُذف أو نُقل.", en: "We couldn't find that. It may have been removed." },
  invalid: { ar: "راجع الحقول المعلَّمة ثم أعد المحاولة.", en: "Check the marked fields and try again." },
  rate_limited: { ar: "محاولات كثيرة متتالية. انتظر دقيقة ثم أعد المحاولة.", en: "Too many tries in a row. Wait a minute and try again." },
  illegal_transition: { ar: "تغيّرت حالة الشحنة قبل أن يصل طلبك. حدّث الصفحة لترى حالتها الآن.", en: "The parcel's status changed before your request arrived. Refresh to see where it is." },
  in_progress: { ar: "الطلب نفسه قيد التنفيذ. لحظة واحدة.", en: "That same request is already being processed." },
  duplicate: { ar: "هذا مسجّل من قبل.", en: "This already exists." },
  too_large: { ar: "الملف أكبر من 8 ميجابايت.", en: "The file is larger than 8 MB." },
  bad_type: { ar: "ارفع صورة JPEG أو PNG أو WebP، أو ملف PDF.", en: "Upload a JPEG, PNG or WebP image, or a PDF." },
  already_merchant: { ar: "لديك حساب متجر بالفعل.", en: "You already have a store account." },
  already_driver: { ar: "هذا الحساب مسجّل كسائق. استخدم بريدًا آخر للمتجر.", en: "This account belongs to a driver. Use another email for a store." },
  already_applied: { ar: "طلبك مسجّل لدينا بالفعل.", en: "Your application is already with us." },
  already_approved: { ar: "هذا المستند مقبول بالفعل.", en: "This document is already approved." },
  ops_account: { ar: "هذا حساب موظف في دفّة. يحذفه المدير فقط.", en: "This is a Daffa staff account. Only an admin can remove it." },
  open_orders: { ar: "لديك شحنات مفتوحة. أكملها أو ألغها أولًا.", en: "You have open parcels. Finish or cancel them first." },
  cash_held: { ar: "سلّم المبالغ التي معك أولًا.", en: "Hand over the cash you're holding first." },
  email_taken: { ar: "لهذا البريد حساب بالفعل.", en: "This email already has an account." },
  nothing_due: { ar: "لا يوجد مبلغ جاهز للتحويل.", en: "There is nothing ready to pay out." },
  payout_closed: { ar: "هذه الدفعة أُغلقت بالفعل.", en: "This payout is already closed." },
  already_deposited: { ar: "جزء من هذا المبلغ سُلّم من قبل.", en: "Some of this cash was already handed over." },
  already_posted: { ar: "هذه الحركة المالية مسجّلة بالفعل.", en: "This money movement is already recorded." },
  needs_force: { ar: "على هذا السائق تنبيهات. راجعها قبل الإسناد.", en: "This driver has warnings. Review them before assigning." },
  documents_pending: { ar: "اقبل المستندات الأربعة أولًا.", en: "Approve all four documents first." },
  already_settled: { ar: "حُوّل هذا المبلغ إلى صاحبه بالفعل. اعكس التحويل أولًا.", en: "This money was already paid out. Reverse that payout first." },
  cash_moved: { ar: "سُلّم نقد هذه الشحنة بالفعل. اعكس إيداعه أولًا.", en: "This parcel's cash was already handed in. Reverse that deposit first." },
  has_business_account: { ar: "هذا الحساب مرتبط بمتجر أو بسائق، فلا يصلح لموظف في دفّة.", en: "This account belongs to a store or a driver, so it can't be a Daffa role." },
  self_change: { ar: "لا يمكنك تغيير صلاحياتك بنفسك.", en: "You can't change your own access." },
  internal: { ar: "حدث خطأ عندنا، ولم يُحفظ شيء. أعد المحاولة بعد قليل.", en: "Something broke on our side and nothing was saved. Try again shortly." },
};
const FIELD_CODES: Record<string, L> = {
  national_address: NATIONAL_ADDRESS_ERROR,
  taken: { ar: "مستخدَم في حساب آخر", en: "Another account already uses this" },
  not_found: { ar: "غير موجود", en: "Not found" }, unavailable: { ar: "غير متاح هنا بعد", en: "Not available here yet" }, invalid: { ar: "القيمة غير صحيحة", en: "This isn't valid" }, above_limit: { ar: "أعلى من الحد المسموح في بلدك", en: "Above the limit for your country" }, required: { ar: "هذا الحقل مطلوب", en: "This is required" },
};
export function errText(e: unknown, l: string): string {
  const x = e instanceof ApiFail ? (CODES[e.code] ?? (e.status === 404 ? CODES.not_found : e.status === 403 ? CODES.forbidden : e.status < 500 && l === "en" ? { ar: e.message, en: e.message } : CODES.internal)) : CODES.internal;
  return l === "en" ? x!.en : x!.ar;
}
export const fieldText = (code: string, l: string) => { const x = FIELD_CODES[code] ?? FIELD_CODES.invalid!; return l === "en" ? x.en : x.ar; };

/* ---------- React Query over the contract ---------- */
/** Key is [path, query], so `invalidate("/orders")` refreshes every order list and detail. */
export function useApi<T>(path: string | null, query?: Query, opts: Omit<UseQueryOptions<T, ApiFail>, "queryKey" | "queryFn"> = {}) {
  return useQuery<T, ApiFail>({ queryKey: [path ?? "-", query ?? {}], queryFn: ({ signal }) => api<T>("GET", path!, { query, signal }), enabled: path !== null, ...opts });
}
export function useApiPages<T>(path: string, query: Query = {}, limit = 25, enabled = true) {
  const r = useInfiniteQuery<Page<T>, ApiFail, { pages: Page<T>[] }, unknown[], string | null>({ queryKey: [path, { ...query, limit, pages: true }], initialPageParam: null, enabled, queryFn: ({ pageParam, signal }) => api<Page<T>>("GET", path, { query: { ...query, limit, cursor: pageParam }, signal }), getNextPageParam: (p) => p.nextCursor });
  return r;
}
export function useInvalidate() {
  const c = useQueryClient();
  return (...prefixes: string[]) => Promise.all(prefixes.map((p) => c.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && q.queryKey[0].startsWith(p) })));
}
/** A write. `refresh` lists path prefixes to refetch once it succeeds. */
export function useAct<T = { ok: true }, V = void>(run: (v: V) => Promise<T>, o: { refresh?: string[]; onDone?: (r: T, v: V) => void; onFail?: (e: ApiFail, v: V) => void } = {}) {
  const inv = useInvalidate();
  return useMutation<T, ApiFail, V>({ mutationFn: run, onSuccess: async (r, v) => { if (o.refresh) void inv(...o.refresh); o.onDone?.(r, v); }, onError: (e, v) => o.onFail?.(e, v) });
}

/* ---------- response shapes the contract file leaves to the routes ---------- */
export type City = { id: string; nameAr: string; nameEn: string; lat: number; lng: number };
export type Country = { code: string; nameAr: string; nameEn: string; currency: Currency; taxBps: number; timezone: string; dialCode: string; codLimitMinor: number; cities: City[] };
export type Address = { id: string; label: string; contactName: string; phone: string; cityId: string; line: string; lat: number; lng: number; isDefault: boolean; createdAt: string };
export type Payout = { id: string; currency: Currency; amountMinor: number; status: "pending" | "paid" | "failed"; method: string; reference: string | null; statement: { orderIds: string[]; codMinor: number; feesMinor: number; paidTo?: string }; paidAt: string | null; createdAt: string };
export type LedgerLine = { id: string; amountMinor: number; currency: Currency; at: string; kind: string; memo: string | null; orderId: string | null };
export type Wallet = { currency: Currency; netMinor: number; withDriversMinor: number; pendingPayoutMinor: number; readyMinor: number; payouts: Payout[]; lines: LedgerLine[] };
export type Overview = { byStatus: Partial<Record<OrderDTO["status"], number>>; last24h: number; wallet: Pick<Wallet, "currency" | "netMinor" | "readyMinor" | "withDriversMinor"> };
export type Analytics = { currency: Currency; daily: { day: string; total: number; delivered: number }[]; cities: { ar: string; en: string; n: number }[]; totals: { total: number; delivered: number; returned: number; spend: number; cod: number; hours: number | null } };
export type Invoice = { id: string; number: string; currency: Currency; periodStart: string; periodEnd: string; subtotalMinor: number; taxMinor: number; totalMinor: number; orderCount: number; createdAt: string };
export type TeamMember = { id: string; name: string; email: string; role: "owner" | "staff"; joinedAt: string };
export type ApiKey = { id: string; name: string; prefix: string; lastUsedAt: string | null; createdAt: string };
export type Webhook = { id: string; url: string; events: string[]; createdAt: string; deliveries: { id: string; event: string; status: "pending" | "delivered" | "failed"; attempt: number; responseCode: number | null; createdAt: string }[] };
export type TicketRow = { id: string; subject: string; status: "open" | "waiting" | "closed"; createdAt: string; updatedAt: string; userName: string; role: string; orderCode: string | null; last: string | null };
export type TicketFull = { id: string; subject: string; status: TicketRow["status"]; createdAt: string; messages: { id: string; body: string; fromOps: boolean; at: string }[] };
export type Notice = { id: string; kind: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; orderId: string | null; readAt: string | null; createdAt: string };
export type BulkResult = { total: number; valid: number; created: { row: number; code: string }[]; errors: { row: number; column: string; message: string }[] };
export type StoreProfile = { id: string; name: string; countryCode: string; phone: string | null; email: string | null; currency: Currency };
export type Proof = { type: "code" | "photo" | "signature"; fileKey: string | null; signaturePath: string | null; recipientName: string | null; createdAt: string } | null;
