import { describe, expect, it, vi } from "vitest";
import type { OrderDTO } from "../src/contract";
import { ApiFail, NetworkFail } from "../src/lib/fail";
import { backoffMs, Outbox, overlay, overlayRoute, type Job, type RouteData } from "../src/queue/outbox";

const order = (id: string, status: OrderDTO["status"] = "assigned") => ({ id, code: `DF${id}`, status, failReason: null, updatedAt: "2026-12-24T08:00:00.000Z" }) as OrderDTO;
const job = (id: string, orderId: string, to: Job["body"]["to"], extra: Partial<Job> = {}) => ({ id, orderId, code: `DF${orderId}`, body: { to, at: "2026-12-24T09:00:00.000Z" }, ...extra });
function make(send: (j: Job) => Promise<OrderDTO>, disk = { v: null as string | null }) {
  const timers: (() => void)[] = [], upload = vi.fn(async (_uri: string) => "usr_1/photo.jpg");
  const box = new Outbox({ read: async () => disk.v, write: async (v) => { disk.v = v; }, upload, send, schedule: (f) => { timers.push(f); } });
  return { box, disk, timers, upload };
}

describe("outbox", () => {
  it("sends in the order the driver acted, across parcels", async () => {
    const seen: string[] = [], { box } = make(async (j) => { seen.push(j.id); return order(j.orderId); });
    for (const j of [job("1", "a", "picked_up"), job("2", "b", "picked_up"), job("3", "a", "in_transit"), job("4", "a", "out_for_delivery")]) await box.add(j);
    await box.drain(); expect(seen).toEqual(["1", "2", "3", "4"]); expect(box.list()).toHaveLength(0);
  });
  it("stops the whole line without signal, then resumes from the same job with the same key", async () => {
    let online = false; const seen: string[] = [], { box, timers } = make(async (j) => { if (!online) throw new NetworkFail(); seen.push(j.id); return order(j.orderId); });
    await box.add(job("1", "a", "picked_up")); await box.add(job("2", "b", "picked_up")); await box.drain();
    expect(seen).toEqual([]); expect(box.list().map((j) => [j.id, j.attempts])).toEqual([["1", 1], ["2", 0]]); expect(timers).toHaveLength(1);
    online = true; timers[0]!(); await box.drain(); expect(seen).toEqual(["1", "2"]);
  });
  it("survives the app being killed", async () => {
    const { box, disk } = make(async () => { throw new NetworkFail(); }); await box.add(job("1", "a", "delivered", { body: { to: "delivered", at: "2026-12-24T09:00:00.000Z", proof: { type: "signature", svgPath: "M0 0" } } })); await box.drain();
    const seen: Job[] = [], next = make(async (j) => { seen.push(j); return order("a"); }, disk); await next.box.load(); await next.box.drain();
    expect(seen[0]).toMatchObject({ id: "1", body: { to: "delivered", proof: { type: "signature", svgPath: "M0 0" } } }); expect(JSON.parse(disk.v!)).toEqual([]);
  });
  it("parks only the refused parcel, and discarding drops the steps built on it", async () => {
    const seen: string[] = [], { box } = make(async (j) => { if (j.id === "1") throw new ApiFail(409, "illegal_transition", "no"); seen.push(j.id); return order(j.orderId); });
    for (const j of [job("1", "a", "picked_up"), job("2", "a", "in_transit"), job("3", "b", "picked_up")]) await box.add(j);
    await box.drain(); expect(seen).toEqual(["3"]); expect(box.list().map((j) => j.state)).toEqual(["rejected", "waiting"]); expect(box.list()[0]!.error?.code).toBe("illegal_transition");
    await box.discard("1"); expect(box.list()).toHaveLength(0);
  });
  it("uploads a photo once and repeats with an identical body", async () => {
    let fail = true; const bodies: string[] = [], { box, upload } = make(async (j) => { bodies.push(JSON.stringify(j.body)); if (fail) { fail = false; throw new NetworkFail(); } return order("a"); });
    await box.add(job("1", "a", "delivered", { photoUri: "file:///p.jpg" })); await box.drain(); await box.drain();
    expect(upload).toHaveBeenCalledTimes(1); expect(bodies).toHaveLength(2); expect(bodies[0]).toBe(bodies[1]); expect(bodies[0]).toContain("usr_1/photo.jpg");
  });
  it("tells the screen what happened: done, refused or saved for later", async () => {
    let mode: "ok" | "no" | "off" = "ok"; const { box } = make(async () => { if (mode === "off") throw new NetworkFail(); if (mode === "no") throw new ApiFail(422, "invalid", "wrong code", { proof: "wrong_code" }); return order("a"); });
    const run = async (id: string) => { await box.add(job(id, id, "delivered")); const s = box.settled(id); await box.drain(); return s; };
    expect(await run("1")).toBe("done"); mode = "no"; expect(await run("2")).toBe("rejected"); mode = "off"; expect(await run("3")).toBe("queued");
  });
  it("runs one sender at a time however often it is woken", async () => {
    let live = 0, peak = 0; const { box } = make(async (j) => { peak = Math.max(peak, ++live); await new Promise((r) => setTimeout(r, 5)); live--; return order(j.orderId); });
    for (let i = 0; i < 4; i++) await box.add(job(String(i), String(i), "picked_up")); await Promise.all([box.drain(), box.drain(), box.drain()]); expect(peak).toBe(1);
  });
  it("waits for a new session instead of dropping work", async () => { const { box, timers } = make(async () => { throw new ApiFail(401, "unauthenticated", "x"); }); await box.add(job("1", "a", "picked_up")); await box.drain(); expect(box.list()[0]!.state).toBe("waiting"); expect(timers).toHaveLength(0); });
  it("backs off up to a minute", () => { expect([1, 2, 3, 10].map(backoffMs)).toEqual([2000, 4000, 8000, 60000]); });
});

describe("local view", () => {
  const w = (j: ReturnType<typeof job>): Job => ({ ...j, attempts: 0, state: "waiting" });
  it("shows the latest unsent status", () => { const o = overlay(order("a"), [w(job("1", "a", "picked_up")), w(job("2", "a", "in_transit"))]); expect(o.status).toBe("in_transit"); expect(o.unsynced).toBe(true); expect(overlay(order("b"), [w(job("1", "a", "picked_up"))])).toEqual(order("b")); });
  it("ignores refused changes", () => { expect(overlay(order("a"), [{ ...w(job("1", "a", "picked_up")), state: "rejected" }]).status).toBe("assigned"); });
  it("moves stops along the cached route", () => {
    const r: RouteData = { stops: [{ id: "a:p", kind: "pickup", at: [0, 0], order: order("a") }, { id: "a:d", kind: "dropoff", at: [1, 1], order: order("a") }, { id: "b:d", kind: "dropoff", at: [2, 2], order: order("b", "out_for_delivery") }, { id: "c:d", kind: "dropoff", at: [3, 3], order: order("c", "out_for_delivery") }], attention: [] };
    const v = overlayRoute(r, [w(job("1", "a", "picked_up")), w(job("2", "b", "delivered")), w(job("3", "c", "delivery_failed", { body: { to: "delivery_failed", reason: "no_answer", at: "x" } }))]);
    expect(v.stops.map((s) => s.id)).toEqual(["a:d"]); expect(v.attention.map((o) => [o.id, o.failReason])).toEqual([["c", "no_answer"]]);
  });
});
