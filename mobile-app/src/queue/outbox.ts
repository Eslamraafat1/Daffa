import type { MoveInput, OrderDTO, OrderStatus } from "../contract";
import { isTemporary } from "../lib/fail";

/** One status change made by the driver, kept until the server confirms it. `id` doubles as the idempotency key. */
export type Job = {
  id: string; orderId: string; code: string; body: MoveInput & { at: string };
  /** A proof photo still on the phone. Replaced by a file key once uploaded. */ photoUri?: string;
  /** The local copy of an uploaded photo, deleted once the server has confirmed the delivery. */ sentPhoto?: string;
  attempts: number; state: "waiting" | "rejected"; error?: { code: string; message: string; fields?: Record<string, string> };
};
export type Outcome = "done" | "rejected" | "queued";
export type OutboxDeps = {
  read(): Promise<string | null>; write(v: string): Promise<void>;
  upload(uri: string): Promise<string>; send(job: Job): Promise<OrderDTO>;
  onSent?(job: Job, order: OrderDTO): void; onChange?(): void;
  schedule?(fn: () => void, ms: number): void;
};
export const backoffMs = (attempts: number) => Math.min(60_000, 2_000 * 2 ** Math.max(0, attempts - 1));

/**
 * Sends jobs strictly in the order they were made. Losing signal stops the line; a refusal parks only that parcel's
 * jobs, because later steps of the same parcel depend on it while other parcels do not.
 */
export class Outbox {
  private jobs: Job[] = [];
  private running: Promise<void> | null = null;
  private waiters = new Map<string, (o: Outcome) => void>();
  private timer = false;
  private closed = false;
  constructor(private readonly d: OutboxDeps) {}

  list(): readonly Job[] { return this.jobs; }
  async load() { try { const raw = await this.d.read(); if (raw) this.jobs = JSON.parse(raw) as Job[]; } catch { this.jobs = []; } this.d.onChange?.(); }
  /** Stops all work, for signing out. Jobs stay on disk. */
  close() { this.closed = true; for (const w of this.waiters.values()) w("queued"); this.waiters.clear(); }

  /** Saved to disk before anything is sent, so a crash or a dead battery loses nothing. */
  async add(job: Omit<Job, "attempts" | "state">): Promise<void> { this.jobs = [...this.jobs, { ...job, attempts: 0, state: "waiting" }]; await this.save(); }
  async retry(id: string) { this.patch(id, { state: "waiting", error: undefined }); await this.save(); return this.drain(); }
  /** Drops a refused job and every later step of the same parcel that was built on it. */
  async discard(id: string) {
    const i = this.jobs.findIndex((j) => j.id === id); if (i < 0) return;
    const orderId = this.jobs[i]!.orderId; this.jobs = this.jobs.filter((j, n) => n < i || j.orderId !== orderId); await this.save();
  }
  /** Resolves when the job is confirmed or refused, or as "queued" if there is no answer in time. */
  settled(id: string, ms = 12_000): Promise<Outcome> {
    const j = this.jobs.find((x) => x.id === id); if (!j) return Promise.resolve("done"); if (j.state === "rejected") return Promise.resolve("rejected");
    return new Promise((res) => { const end = (o: Outcome) => { clearTimeout(t); this.waiters.delete(id); res(o); }, t = setTimeout(() => end("queued"), ms); this.waiters.set(id, end); });
  }
  drain(): Promise<void> { return (this.running ??= this.run().finally(() => { this.running = null; })); }

  private async run() {
    for (;;) {
      if (this.closed) return;
      const blocked = new Set(this.jobs.filter((j) => j.state === "rejected").map((j) => j.orderId)), job = this.jobs.find((j) => j.state === "waiting" && !blocked.has(j.orderId));
      if (!job) return;
      try {
        let next = job;
        if (job.photoUri) {
          // Keep the uploaded key on disk: a repeat must carry the same body or the server treats it as a different request.
          const fileKey = await this.d.upload(job.photoUri);
          next = { ...job, photoUri: undefined, sentPhoto: job.photoUri, body: { ...job.body, proof: { type: "photo", fileKey } } };
          this.patch(job.id, next); await this.save();
        }
        const order = await this.d.send(next);
        this.jobs = this.jobs.filter((j) => j.id !== job.id); await this.save();
        this.d.onSent?.(next, order); this.waiters.get(job.id)?.("done");
      } catch (e) {
        const x = e as { code?: string; message?: string; fields?: Record<string, string>; status?: number };
        if (isTemporary(e) || x.status === 401) {
          const attempts = job.attempts + 1; this.patch(job.id, { attempts }); await this.save();
          for (const w of [...this.waiters.values()]) w("queued");
          if (x.status !== 401) this.later(backoffMs(attempts));
          return;
        }
        this.patch(job.id, { state: "rejected", attempts: job.attempts + 1, error: { code: x.code ?? "error", message: x.message ?? "", fields: x.fields } }); await this.save();
        for (const j of this.jobs) if (j.orderId === job.orderId) this.waiters.get(j.id)?.("rejected");
      }
    }
  }
  private later(ms: number) { if (this.timer || !this.d.schedule) return; this.timer = true; this.d.schedule(() => { this.timer = false; void this.drain(); }, ms); }
  private patch(id: string, p: Partial<Job>) { this.jobs = this.jobs.map((j) => (j.id === id ? { ...j, ...p } : j)); }
  private async save() { this.d.onChange?.(); await this.d.write(JSON.stringify(this.jobs)); }
}

/* ---------- what the driver sees before the server knows ---------- */
export type Local<T> = T & { unsynced?: boolean };
export function overlay(o: OrderDTO, jobs: readonly Job[]): Local<OrderDTO> {
  const mine = jobs.filter((j) => j.orderId === o.id && j.state === "waiting"), last = mine.at(-1);
  if (!last) return o;
  return { ...o, status: last.body.to as OrderStatus, failReason: last.body.reason ?? o.failReason, updatedAt: last.body.at, unsynced: true };
}
export type RouteStop = { id: string; kind: "pickup" | "dropoff"; at: [number, number]; order: OrderDTO };
export type RouteData = { stops: RouteStop[]; attention: OrderDTO[] };
/** Applies unsent changes to the cached route: finished stops leave the list even without signal. */
export function overlayRoute(r: RouteData, jobs: readonly Job[]): { stops: Local<RouteStop>[]; attention: Local<OrderDTO>[] } {
  const stops: Local<RouteStop>[] = [], attention: Local<OrderDTO>[] = r.attention.map((o) => overlay(o, jobs)).filter((o) => o.status === "delivery_failed");
  for (const s of r.stops) {
    const order = overlay(s.order, jobs);
    if (s.kind === "pickup" && order.status !== "assigned") continue;
    if (["delivered", "returned", "cancelled"].includes(order.status)) continue;
    if (order.status === "delivery_failed") { if (!attention.some((o) => o.id === order.id)) attention.push(order); continue; }
    stops.push({ ...s, order, unsynced: order.unsynced });
  }
  return { stops, attention };
}
