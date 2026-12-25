import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Currency, Me, OfferDTO, OrderDTO, OrderStatus, Page, PayoutMethodDTO, PublicTracking } from "@/contract";
import type { CountryCode } from "@/contract/brand";
import { useJobs } from "@/queue";
import { overlay, overlayRoute, type Local, type RouteData } from "@/queue/outbox";
import { api } from "./api";
import { ApiFail } from "./fail";
import { useFallbackPoll } from "./live";

/* Shapes of endpoints whose types are not in the shared contract. */
export type Country = { code: CountryCode; nameAr: string; nameEn: string; currency: Currency; dialCode: string; codLimitMinor: number; cities: City[] };
export type City = { id: string; nameAr: string; nameEn: string; lat: number; lng: number };
export type CashInfo = { currency: Currency; heldMinor: number; limitMinor: number; usedBps: number; remainingMinor: number; level: "ok" | "near" | "blocked" };
export type DriverHome = { status: string; online: boolean; shiftStartedAt: string | null; reliability: number; currency: Currency; offer: OfferDTO | null; cash: CashInfo; openOrders: number; last24h: { delivered: number; earnedMinor: number } };
export type Payout = { id: string; amountMinor: number; currency: Currency; status: "pending" | "paid" | "failed"; reference: string | null; paidAt: string | null; createdAt: string; statement: { orderIds: string[]; codMinor: number; feesMinor: number } };
export type Line = { id: string; amountMinor: number; currency: Currency; at: string; kind: string; memo: string | null; orderId: string | null };
export type Earnings = { currency: Currency; balanceMinor: number; daily: { day: string; count: number; earnedMinor: number }[]; payouts: Payout[]; lines: Line[]; completed: number; reliability: number };
export type Cash = CashInfo & { collections: { id: string; code: string; amountMinor: number; status: "held" | "deposited" | "settled"; at: string }[] };
export type Overview = { byStatus: Partial<Record<OrderStatus, number>>; last24h: number; wallet: { currency: Currency; netMinor: number; readyMinor: number; withDriversMinor: number } };
export type Wallet = { currency: Currency; netMinor: number; withDriversMinor: number; pendingPayoutMinor: number; readyMinor: number; payouts: Payout[]; lines: Line[] };
export type Address = { id: string; label: string; contactName: string; phone: string; cityId: string; line: string; lat: number; lng: number; isDefault: boolean };
export type Notice = { id: string; kind: string; titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; orderId: string | null; readAt: string | null; createdAt: string };
export type Ticket = { id: string; subject: string; status: "open" | "waiting" | "closed"; createdAt: string; updatedAt: string; orderCode: string | null; last: string | null };
export type Chat = Ticket & { messages: { id: string; body: string; fromOps: boolean; at: string }[] };
export type Proof = { type: "code" | "photo" | "signature"; fileKey: string | null; signaturePath: string | null; recipientName: string | null; createdAt: string };
export type Invoice = { id: string; number: string; currency: Currency; periodStart: string; totalMinor: number; orderCount: number };

const get = <T,>(path: string) => () => api<T>("GET", path);

/** null means signed out. A cached answer keeps the app usable without signal. */
export const useMe = () => useQuery({ queryKey: ["me"], staleTime: 60_000, queryFn: async () => { try { return await api<Me>("GET", "/me"); } catch (e) { if (e instanceof ApiFail && e.status === 401) return null; throw e; } } });
export const useCountries = () => useQuery({ queryKey: ["countries"], staleTime: 86_400_000, queryFn: get<Country[]>("/countries") });

export function useOrders(filter: { status?: OrderStatus | "open"; q?: string; limit?: number }, enabled = true) {
  const poll = useFallbackPoll(20_000), limit = filter.limit ?? 20;
  return useInfiniteQuery({
    queryKey: ["orders", filter.status ?? "all", filter.q ?? "", limit], enabled, refetchInterval: poll, initialPageParam: "", getNextPageParam: (p: Page<OrderDTO>) => p.nextCursor ?? undefined,
    queryFn: ({ pageParam }) => api<Page<OrderDTO>>("GET", `/orders?${new URLSearchParams({ limit: String(limit), ...(filter.status ? { status: filter.status } : {}), ...(filter.q ? { q: filter.q } : {}), ...(pageParam ? { cursor: pageParam } : {}) })}`),
  });
}
/** One order with unsent changes applied. Falls back to the cached route, so a stop opens without signal. */
export function useOrder(id: string) {
  const poll = useFallbackPoll(10_000), jobs = useJobs(), route = useQuery<RouteData>({ queryKey: ["route"], enabled: false });
  const q = useQuery({ queryKey: ["order", id], enabled: !!id, queryFn: get<OrderDTO>(`/orders/${id}`), refetchInterval: (x) => (x.state.data && ["delivered", "returned", "cancelled"].includes(x.state.data.status) ? false : poll) });
  const base = q.data ?? route.data?.stops.find((s) => s.order.id === id)?.order ?? route.data?.attention.find((o) => o.id === id);
  const order: Local<OrderDTO> | undefined = useMemo(() => (base ? overlay(base, jobs) : undefined), [base, jobs]);
  return { ...q, order };
}
export const useProof = (id: string, on: boolean) => useQuery({ queryKey: ["proof", id], enabled: on, queryFn: get<Proof | null>(`/orders/${id}/proof`) });
export function useTracking(code: string) { const poll = useFallbackPoll(10_000, 30_000); return useQuery({ queryKey: ["track", code], enabled: !!code, refetchInterval: poll, queryFn: get<PublicTracking>(`/track/${encodeURIComponent(code)}`) }); }

export const useOverview = () => useQuery({ queryKey: ["overview"], refetchInterval: useFallbackPoll(20_000), queryFn: get<Overview>("/merchant/overview") });
export const useWallet = () => useQuery({ queryKey: ["wallet"], queryFn: get<Wallet>("/merchant/wallet") });
export const useInvoices = () => useQuery({ queryKey: ["invoices"], queryFn: get<Invoice[]>("/merchant/invoices") });
/** An empty list is always checked again: an old one would keep asking a new store for an address it has just saved. */
export const useAddresses = () => useQuery({ queryKey: ["addresses"], staleTime: (q) => ((q.state.data as Address[] | undefined)?.length ? 60_000 : 0), queryFn: get<Address[]>("/addresses") });

/** An offer lasts 30 seconds, so an online driver without a live stream polls quickly. */
export const useHome = () => { const fast = useFallbackPoll(4_000, 15_000); return useQuery({ queryKey: ["home"], queryFn: get<DriverHome>("/driver/home"), refetchInterval: (q) => (q.state.data?.online ? fast : 30_000) }); };
export function useRoute(enabled = true) { const jobs = useJobs(), q = useQuery({ queryKey: ["route"], enabled, queryFn: get<RouteData>("/driver/route"), refetchInterval: useFallbackPoll(20_000) }); return { ...q, route: useMemo(() => (q.data ? overlayRoute(q.data, jobs) : undefined), [q.data, jobs]) }; }
export const usePayoutMethod = () => useQuery({ queryKey: ["payout-method"], queryFn: get<PayoutMethodDTO>("/me/payout-method") });
export const useCash = () => useQuery({ queryKey: ["cash"], queryFn: get<Cash>("/driver/cash") });
export const useEarnings = () => useQuery({ queryKey: ["earnings"], queryFn: get<Earnings>("/driver/earnings") });

export const useInbox = () => useQuery({ queryKey: ["inbox"], refetchInterval: useFallbackPoll(30_000), queryFn: get<{ items: Notice[]; unread: number; nextCursor: string | null }>("/notifications?limit=50") });
export const useTickets = () => useQuery({ queryKey: ["tickets"], refetchInterval: useFallbackPoll(20_000), queryFn: get<Ticket[]>("/tickets") });
export const useChat = (id: string) => useQuery({ queryKey: ["ticket", id], refetchInterval: useFallbackPoll(6_000), queryFn: get<Chat>(`/tickets/${id}`) });
