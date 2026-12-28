import { actorFrom } from "@/server/api";
import { subscribe, type LiveEvent } from "@/server/bus";
import { isOps } from "@/server/services/core";
import { wake } from "@/server/wake";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

/** Server-Sent Events. Each listener only receives what its role may see. `?code=` follows one public shipment. */
export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code")?.toUpperCase() ?? null;
  const a = code ? null : await actorFrom(req.headers);
  if (!code && !a) return Response.json({ error: { code: "unauthenticated", message: "Sign in first", requestId: "live" } }, { status: 401 });
  const filter = (e: LiveEvent): unknown => {
    if (code) return e.type === "order" && e.code === code ? { type: "order", status: e.status } : e.type === "driver" && e.codes?.includes(code) ? { type: "driver", lat: e.lat, lng: e.lng } : null;
    if (e.type === "notification") return e.userId === a!.userId ? { type: e.type } : null;
    if (isOps(a!)) return e;
    if (e.type === "ticket") return e.userId === a!.userId ? e : null;
    if (e.type === "offer") return e.driverId === a!.driverId ? e : null;
    if (e.type === "order") return (a!.merchantId && e.merchantId === a!.merchantId) || (a!.driverId && e.driverId === a!.driverId) ? e : null;
    return a!.merchantId && e.merchantIds?.includes(a!.merchantId) ? { type: "driver", driverId: e.driverId, lat: e.lat, lng: e.lng, online: true } : null;
  };
  const enc = new TextEncoder(); let stop: (() => void) | undefined, beat: ReturnType<typeof setInterval> | undefined;
  const end = () => { stop?.(); if (beat) clearInterval(beat); };
  const stream = new ReadableStream<Uint8Array>({
    async start(c) {
      const send = (s: string) => { try { c.enqueue(enc.encode(s)); } catch { end(); } };
      send("retry: 3000\n\n: open\n\n");
      stop = await subscribe((e) => { const v = filter(e); if (v) send(`data: ${JSON.stringify(v)}\n\n`); });
      beat = setInterval(() => { send(": beat\n\n"); if (a) void wake(); }, 20_000);
      req.signal.addEventListener("abort", () => { end(); try { c.close(); } catch { /* already closed */ } });
    },
    cancel: end,
  });
  return new Response(stream, { headers: { "content-type": "text/event-stream", "cache-control": "no-cache, no-transform", connection: "keep-alive", "x-accel-buffering": "no" } });
}
