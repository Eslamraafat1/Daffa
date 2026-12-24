import { useQueryClient, type QueryClient } from "@tanstack/react-query";
import { fetch as streamFetch } from "expo/fetch";
import { useEffect } from "react";
import { AppState, Platform } from "react-native";
import type { OrderDTO, PublicTracking } from "@/contract";
import { sessionHeaders } from "./auth";
import { API_ORIGIN } from "./config";
import { sseParser } from "./sse";
import { createStore } from "./store";

type LiveEvent = { type: "order"; orderId?: string; code?: string; status: string } | { type: "driver"; driverId?: string; lat: number; lng: number } | { type: "offer"; status: string } | { type: "notification" } | { type: "ticket"; ticketId: string };
/** While the stream is down, queries poll. */
export const live = createStore({ connected: false });
export const useFallbackPoll = (ms: number, connectedMs = 45_000) => (live.useValue((s) => s.connected) ? connectedMs : ms);

function apply(qc: QueryClient, e: LiveEvent, code?: string) {
  const again = (...key: string[]) => void qc.invalidateQueries({ queryKey: key });
  if (code) {
    if (e.type === "driver") qc.setQueryData<PublicTracking>(["track", code], (t) => (t ? { ...t, driver: { lat: e.lat, lng: e.lng, at: new Date().toISOString() } } : t));
    else again("track", code);
    return;
  }
  if (e.type === "order") { again("orders"); again("order", e.orderId ?? ""); again("route"); again("home"); again("overview"); again("wallet"); }
  if (e.type === "offer") again("home");
  if (e.type === "notification") again("inbox");
  if (e.type === "ticket") { again("tickets"); again("ticket", e.ticketId); }
  if (e.type === "driver" && e.driverId) qc.setQueriesData<OrderDTO>({ queryKey: ["order"] }, (o: OrderDTO | undefined): OrderDTO | undefined => (o && o.driverId === e.driverId && o.driverPosition !== undefined ? { ...o, driverPosition: { lat: e.lat, lng: e.lng, at: new Date().toISOString() } } : o));
}

/** Keeps one event stream open while the app is on screen. Give a code to follow a single public parcel. */
export function useLive(enabled: boolean, code?: string) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!enabled) return;
    let stop: AbortController | null = null, dead = false, tries = 0, timer: ReturnType<typeof setTimeout> | undefined;
    const open = async () => {
      if (dead || stop) return;
      const mine = (stop = new AbortController());
      try {
        const res = await streamFetch(`${API_ORIGIN}/api/v1/live${code ? `?code=${code}` : ""}`, { signal: mine.signal, headers: { accept: "text/event-stream", ...sessionHeaders() }, credentials: Platform.OS === "web" ? "include" : "omit" });
        if (!res.ok || !res.body) throw new Error("no stream");
        live.set({ connected: true }); tries = 0;
        const feed = sseParser((json) => { try { apply(qc, JSON.parse(json) as LiveEvent, code); } catch { /* skip a malformed event */ } }), dec = new TextDecoder(), reader = res.body.getReader();
        for (;;) { const { done, value } = await reader.read(); if (done) break; feed(dec.decode(value as Uint8Array, { stream: true })); }
      } catch { /* reconnect below */ }
      if (stop === mine) stop = null;
      live.set({ connected: false });
      if (!dead && AppState.currentState !== "background") timer = setTimeout(() => void open(), Math.min(30_000, 1500 * 2 ** tries++));
    };
    const close = () => { clearTimeout(timer); stop?.abort(); stop = null; };
    void open();
    const sub = AppState.addEventListener("change", (s) => { if (s === "active") { tries = 0; void open(); } else if (s === "background") close(); });
    return () => { dead = true; sub.remove(); close(); live.set({ connected: false }); };
  }, [enabled, code, qc]);
}
