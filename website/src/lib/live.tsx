"use client";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import type { OrderStatus } from "@/contract";

export type LiveMsg =
  | { type: "order"; orderId: string; code: string; status: OrderStatus; merchantId: string; driverId: string | null }
  | { type: "driver"; driverId: string; lat: number; lng: number; online: boolean; heading?: number | null }
  | { type: "offer"; driverId: string; offerId: string; status: string; orderId: string }
  | { type: "notification" } | { type: "ticket"; ticketId: string; userId: string };
export type LiveState = "connecting" | "live" | "polling";
type Fn = (m: LiveMsg) => void;
const Ctx = createContext<{ state: LiveState; on: (f: Fn) => () => void }>({ state: "connecting", on: () => () => undefined });
/** Which cached paths each event makes stale. Driver moves are too frequent to refetch: listen with useLiveEvent. */
const STALE: Partial<Record<LiveMsg["type"], string[]>> = { order: ["/orders", "/merchant/overview", "/ops/board"], offer: ["/ops/board"], notification: ["/notifications"], ticket: ["/tickets"] };
const POLL_MS = 15_000;

/** One EventSource per tab. If it cannot stay open, everything on screen is refetched every 15 seconds instead. */
export function LiveProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient(), subs = useRef(new Set<Fn>()), [state, set] = useState<LiveState>("connecting");
  useEffect(() => {
    const dirty = new Set<string>(); let flush: ReturnType<typeof setTimeout> | undefined, poll: ReturnType<typeof setInterval> | undefined, es: EventSource | undefined, fails = 0, retry: ReturnType<typeof setTimeout> | undefined, dead = false;
    const stale = (ps: string[]) => qc.invalidateQueries({ predicate: (q) => typeof q.queryKey[0] === "string" && ps.some((p) => (q.queryKey[0] as string).startsWith(p)) });
    const startPoll = () => { set("polling"); poll ??= setInterval(() => { if (!document.hidden) void qc.invalidateQueries({ refetchType: "active" }); }, POLL_MS); };
    const open = () => {
      if (dead) return; es = new EventSource("/api/v1/live");
      es.onopen = () => { if (fails) void qc.invalidateQueries({ refetchType: "active" }); fails = 0; if (poll) { clearInterval(poll); poll = undefined; } set("live"); };
      es.onmessage = (e) => {
        const m = JSON.parse(e.data as string) as LiveMsg; subs.current.forEach((f) => f(m));
        for (const p of STALE[m.type] ?? []) dirty.add(p);
        // Bursts (a bulk import, a simulation) become one refetch.
        if (dirty.size) flush ??= setTimeout(() => { flush = undefined; const ps = [...dirty]; dirty.clear(); void stale(ps); }, 350);
      };
      es.onerror = () => { fails++; if (fails < 3 && es?.readyState !== EventSource.CLOSED) return; es?.close(); startPoll(); retry = setTimeout(open, 60_000); };
    };
    open();
    return () => { dead = true; es?.close(); clearTimeout(flush); clearTimeout(retry); clearInterval(poll); };
  }, [qc]);
  const [on] = useState(() => (f: Fn) => { subs.current.add(f); return () => { subs.current.delete(f); }; });
  return <Ctx.Provider value={{ state, on }}>{children}</Ctx.Provider>;
}
export const useLive = () => useContext(Ctx).state;
export function useLiveEvent(fn: Fn) { const { on } = useContext(Ctx), ref = useRef(fn); useEffect(() => { ref.current = fn; }); useEffect(() => on((m) => ref.current(m)), [on]); }
