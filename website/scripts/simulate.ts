/**
 * Moves demo drivers and advances demo orders through the same HTTP API the apps use.
 *   npm run simulate -- --minutes 10 --country EG --drivers 8 --speed 1 --url http://localhost:3000
 * Only demo accounts from the seed are touched, and only on this machine.
 */
import { randomUUID } from "node:crypto";
import { COUNTRIES, DEMO, PHONE } from "../src/server/seed/data";
import type { CountryCode } from "../src/config/brand";
import type { OfferDTO, OrderDTO, OrderStatus, Page } from "../src/contract";
import { STATUS_LABELS, type FailReason } from "../src/contract/status";
import { haversineM, type LngLat } from "../src/engines/geo";

type Options = { minutes: number; country: string | null; drivers: number; speed: number; url: string };
const HELP = `Daffa simulator · محاكي دفّة
  --minutes N    how long to run, default 10            المدة بالدقائق
  --country XX   one country only: EG SA AE OM BH KW QA  بلد واحد فقط
  --drivers N    drivers on the road, default 8          عدد السائقين
  --speed N      1 is about 600 km/h, default 1          سرعة الحركة
  --url URL      local server, default http://localhost:3000`;
function options(argv: string[]): Options {
  const o: Options = { minutes: 10, country: null, drivers: 8, speed: 1, url: "http://localhost:3000" };
  for (let i = 0; i < argv.length; i++) {
    const [k, inline] = argv[i]!.split("="), v = () => inline ?? argv[++i] ?? "", n = (min: number, max: number) => { const x = Number(v()); if (!(x >= min && x <= max)) stop(`${k} must be ${min} to ${max}`, `قيمة ${k} من ${min} إلى ${max}`); return x; };
    if (k === "--help" || k === "-h") { console.log(HELP); process.exit(0); }
    else if (k === "--minutes") o.minutes = n(0.2, 720); else if (k === "--drivers") o.drivers = Math.round(n(1, 40)); else if (k === "--speed") o.speed = n(0.1, 10); else if (k === "--url") o.url = v().replace(/\/$/, "");
    else if (k === "--country") { o.country = v().toUpperCase(); if (!COUNTRIES.some((c) => c.code === o.country)) stop("Unknown country", "بلد غير معروف"); } else stop(`Unknown option ${k}\n${HELP}`, "خيار غير معروف");
  }
  return o;
}
function stop(en: string, ar: string): never { console.error(`\n${en}\n${ar}\n`); process.exit(1); }
const say = (en: string, ar: string) => console.log(`${new Date().toTimeString().slice(0, 8)}  ${en}  ·  ${ar}`);
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)]!, chance = (p: number) => Math.random() < p;

class Fail extends Error { constructor(readonly status: number, readonly code: string, message: string) { super(message); } }
/** One signed-in demo account, using cookies exactly like a browser. */
class Session {
  private cookie = "";
  constructor(private readonly url: string, readonly email: string) {}
  async signIn() {
    for (let k = 0; k < 6; k++) {
      const r = await fetch(`${this.url}/api/auth/sign-in/email`, { method: "POST", headers: { "content-type": "application/json", origin: this.url }, body: JSON.stringify({ email: this.email, password: DEMO.password }) });
      if (r.ok) { this.cookie = r.headers.getSetCookie().map((c) => c.split(";")[0]).join("; "); return this; }
      if (r.status !== 429) throw new Fail(r.status, "sign_in", `Could not sign in ${this.email}. Run npm run setup first.`);
      if (over) throw new Fail(0, "stopped", "stopped");
      say("Sign-in limit reached, waiting 15 s", "بلغنا حد محاولات الدخول، ننتظر 15 ثانية"); await wait(15_000);
    }
    throw new Fail(429, "rate_limited", "Sign-in is still limited");
  }
  async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const r = await fetch(`${this.url}/api/v1${path}`, { method, signal: AbortSignal.timeout(60_000), headers: { cookie: this.cookie, "idempotency-key": randomUUID(), ...(body === undefined ? {} : { "content-type": "application/json" }) }, body: body === undefined ? undefined : JSON.stringify(body) });
    const data = (await r.json().catch(() => null)) as T & { error?: { code: string; message: string } }; if (!r.ok) throw new Fail(r.status, data?.error?.code ?? "http", data?.error?.message ?? `HTTP ${r.status}`); return data;
  }
}

type Rider = { id: string; name: string; country: string; at: LngLat; s: Session; hold: number; offerSeen: string | null; stops: { kind: string; at: LngLat; order: OrderDTO }[]; stale: boolean; load: number };
type DriverRow = { id: string; name: string; email: string; country: string; isDemo: boolean };
type CashRow = { driverId: string; driver: string; heldMinor: number; usedBps: number; collections: { id: string }[] };
const TICK = 3_000, riders: Rider[] = [], tally = { created: 0, delivered: 0, failed: 0, returned: 0 };
let over = false, admin: Session | undefined, closing: Promise<void> | null = null;

const bearing = (a: LngLat, b: LngLat) => (Math.atan2((b[0] - a[0]) * Math.cos((a[1] * Math.PI) / 180), b[1] - a[1]) * 180 / Math.PI + 360) % 360;
/** A short step towards the target with a little sideways drift, so the path looks driven and not ruled. */
function step(from: LngLat, to: LngLat, metres: number): LngLat { const d = haversineM(from, to); if (d <= metres) return to; const f = metres / d, w = (Math.random() - 0.5) * 0.25 * f; return [from[0] + (to[0] - from[0]) * f - (to[1] - from[1]) * w, from[1] + (to[1] - from[1]) * f + (to[0] - from[0]) * w]; }
const first = (name: string) => name.replace(/\s*\(تجريبي\)$/, "");
const NEXT: Partial<Record<OrderStatus, OrderStatus>> = { picked_up: "in_transit", in_transit: "out_for_delivery", rescheduled: "out_for_delivery" };

async function move(r: Rider, o: OrderDTO, to: OrderStatus, more: object = {}) { await r.s.call("POST", `/orders/${o.id}/move`, { to, lat: r.at[1], lng: r.at[0], ...more }); r.stale = true; say(`${o.code} ${STATUS_LABELS[to].en.toLowerCase()}, driver ${r.id.slice(-4)}`, `${STATUS_LABELS[to].ar}، ${first(r.name)}`); }
async function ride(r: Rider, speed: number) {
  if (r.hold > 0) { r.hold--; return; }
  const offer = r.load < 4 ? await r.s.call<OfferDTO | null>("GET", "/driver/offer") : null;
  if (offer && r.offerSeen !== offer.id) r.offerSeen = offer.id; // look at it for one beat, as a person would
  else if (offer) { const accept = chance(0.88); await r.s.call("POST", `/driver/offers/${offer.id}`, { accept }); r.stale = true; say(`Driver ${r.id.slice(-4)} ${accept ? "accepted" : "declined"} an offer`, accept ? `قبل ${first(r.name)} عرضًا` : `اعتذر ${first(r.name)} عن عرض`); }
  if (r.stale) { const route = await r.s.call<{ stops: Rider["stops"]; attention: OrderDTO[] }>("GET", "/driver/route"); r.stops = route.stops; r.load = new Set(route.stops.map((x) => x.order.id)).size + route.attention.length; r.stale = false; }
  const next = r.stops[0], target: LngLat = next ? next.at : [r.at[0] + (Math.random() - 0.5) * 0.004, r.at[1] + (Math.random() - 0.5) * 0.004];
  const to = step(r.at, target, next ? 500 * speed : 60), heading = Math.round(bearing(r.at, to)); r.at = to;
  await r.s.call("POST", "/driver/location", { points: [{ lat: to[1], lng: to[0], heading, speed: 9, at: new Date().toISOString() }] });
  if (!next) { if (chance(0.15)) r.stale = true; return; }
  const o = next.order, near = haversineM(to, next.at) < 40;
  if (NEXT[o.status] && (o.status !== "in_transit" || haversineM(to, next.at) < 4_000)) return move(r, o, NEXT[o.status]!);
  if (!near) return;
  r.hold = 1;
  if (o.status === "assigned") return move(r, o, "picked_up");
  if (o.status === "returning") { await move(r, o, "returned"); tally.returned++; return; }
  if (o.status !== "out_for_delivery") { r.stale = true; return; }
  if (chance(0.1)) { const reason = pick<FailReason>(o.codMinor ? ["no_answer", "not_available", "cash_not_ready"] : ["no_answer", "not_available", "wrong_address"]); await move(r, o, "delivery_failed", { reason }); tally.failed++; return; }
  // The recipient reads the code from their text message; here the control room looks it up instead.
  const { deliveryPin } = await admin!.call<OrderDTO>("GET", `/orders/${o.id}`);
  await move(r, o, "delivered", { proof: { type: "code", code: deliveryPin }, recipientName: o.recipientName, ...(o.codMinor ? { cashCollectedMinor: o.codMinor } : {}) }); tally.delivered++;
}

/** Shops keep selling: a new order whenever a country's queue runs low. */
async function shop(m: { s: Session; country: CountryCode; address?: { id: string; cityId: string; lat: number; lng: number } }) {
  m.address ??= (await m.s.call<NonNullable<typeof m.address>[]>("GET", "/addresses"))[0]; if (!m.address) return;
  const c = COUNTRIES.find((x) => x.code === m.country)!, a = m.address, cod = chance(0.65) ? c.u * (40 + Math.floor(Math.random() * 160)) : 0;
  const o = await m.s.call<OrderDTO>("POST", "/orders", { pickupAddressId: a.id, service: "same_day", vehicle: "bike", recipientName: pick(DEMO.recipients), recipientPhone: PHONE[m.country](700 + Math.floor(Math.random() * 90)), cityId: a.cityId, addressLine: `${pick(DEMO.streets)}، ${10 + Math.floor(Math.random() * 80)}`, ...(m.country === "SA" ? { nationalAddress: "RHMA3184" } : {}), lat: a.lat + (Math.random() - 0.5) * 0.07, lng: a.lng + (Math.random() - 0.5) * 0.07, contents: pick(DEMO.contents), weightG: 300 + Math.floor(Math.random() * 3_000), codMinor: cod, notes: "محاكاة، ليست شحنة حقيقية. Simulated, not a real parcel.", confirm: true });
  tally.created++; say(`New order ${o.code} in ${c.en}`, `شحنة جديدة في ${c.ar}`);
}
/** What people in the control room do: decide on failed parcels, and take in cash before it stops a driver. */
async function office(ops: Session, finance: Session, mine: Set<string>) {
  const { items } = await ops.call<Page<OrderDTO>>("GET", "/orders?status=delivery_failed&limit=50");
  for (const o of items.filter((x) => x.driverId && mine.has(x.driverId) && Date.now() - new Date(x.updatedAt).getTime() > 12_000).slice(0, 2)) { const to = chance(0.7) ? "rescheduled" as const : "returning" as const; await ops.call("POST", `/orders/${o.id}/move`, { to, note: "محاكاة · simulation" }); const r = riders.find((x) => x.id === o.driverId); if (r) r.stale = true; say(`Dispatch: ${o.code} ${STATUS_LABELS[to].en.toLowerCase()}`, `قرار التوزيع: ${STATUS_LABELS[to].ar}`); }
  for (const c of (await finance.call<CashRow[]>("GET", "/ops/cod")).filter((x) => mine.has(x.driverId) && x.usedBps > 7_000).slice(0, 1)) { await finance.call("POST", "/ops/cod/deposit", { driverId: c.driverId, collectionIds: c.collections.map((x) => x.id), countedMinor: c.heldMinor }); say(`Finance took in cash for ${c.collections.length} parcels`, `سلّم ${first(c.driver)} ما معه من نقد`); }
}

/** Leaves things as they were: drivers off shift, the notice gone. Orders stay where they got to. */
const close = (why: [string, string]) => (closing ??= (async () => {
  over = true; say(...why);
  await Promise.allSettled(riders.map((r) => r.s.call("POST", "/driver/shift", { online: false })));
  await admin?.call("POST", "/ops/simulation", { seconds: 0 }).catch(() => undefined);
  say(`Done: ${tally.created} created, ${tally.delivered} delivered, ${tally.failed} failed, ${tally.returned} returned`, `انتهت: أُنشئت ${tally.created}، سُلّمت ${tally.delivered}، تعذّرت ${tally.failed}، أُعيدت ${tally.returned}`);
})());

async function main() {
  const o = options(process.argv.slice(2)), host = new URL(o.url).hostname;
  if (process.env.NODE_ENV === "production" || process.env.VERCEL_ENV === "production" || !["localhost", "127.0.0.1", "[::1]"].includes(host)) stop("The simulator only runs against a development server on this machine. Refusing.", "المحاكي يعمل على خادم تطوير على هذا الجهاز فقط. لن يبدأ.");
  for (const sig of ["SIGINT", "SIGTERM", "SIGBREAK"] as const) process.on(sig, () => { if (closing) process.exit(130); void close(["Stopping, one moment", "نوقف المحاكاة، لحظة"]).then(() => process.exit(0)); });
  say(`Simulation on ${o.url} for ${o.minutes} min. Ctrl+C stops it.`, `محاكاة لمدة ${o.minutes} دقيقة. أوقفها بـ Ctrl+C`);
  await fetch(`${o.url}/api/v1/countries`, { signal: AbortSignal.timeout(60_000) }).catch(() => stop(`Nothing answers at ${o.url}. Start it with npm run dev first.`, "الخادم لا يعمل. شغّله أولًا بالأمر npm run dev"));
  admin = await new Session(o.url, DEMO.ops[0][2]).signIn();
  // The server refuses this call in production, whatever address was given.
  await admin.call("POST", "/ops/simulation", { seconds: 60 });
  const board = await admin.call<{ drivers: { id: string; lat: number | null; lng: number | null; active: number }[] }>("GET", "/ops/board"), rows = (await admin.call<DriverRow[]>("GET", `/ops/drivers?status=approved${o.country ? `&country=${o.country}` : ""}`)).filter((d) => d.isDemo && d.email.endsWith("@demo.daffa.example"));
  // Take turns between countries, so a small crew still covers the map.
  const queue = rows.map((d) => ({ d, rank: rows.filter((x) => x.country === d.country && x.email < d.email).length, pos: board.drivers.find((x) => x.id === d.id) })).filter((x) => x.pos?.lat != null).sort((a, b) => a.rank - b.rank).slice(0, o.drivers);
  if (!queue.length) stop("No approved demo drivers found. Run npm run setup.", "لا يوجد سائقون تجريبيون. شغّل npm run setup");
  const [ops, finance] = [await new Session(o.url, DEMO.ops[1][2]).signIn(), await new Session(o.url, DEMO.ops[2][2]).signIn()], lands = [...new Set(queue.map((x) => x.d.country))] as CountryCode[], shops: Parameters<typeof shop>[0][] = [], ends = Date.now() + o.minutes * 60_000, mine = new Set<string>();
  // Sign-in is limited to 8 a minute, so the crew comes on shift one by one while the rest already work.
  const arrivals = (async () => {
    for (const { d, pos } of queue) { if (over) return; const s = await new Session(o.url, d.email).signIn(); if (over) return; await s.call("POST", "/driver/shift", { online: true, lat: pos!.lat, lng: pos!.lng }); riders.push({ id: d.id, name: d.name, country: d.country, at: [pos!.lng!, pos!.lat!], s, hold: 0, offerSeen: null, stops: [], stale: true, load: 0 }); mine.add(d.id); say(`Driver ${d.id.slice(-4)} is on shift in ${d.country}`, `${first(d.name)} بدأ ورديته`); await wait(7_600); }
    for (const country of lands) { if (over) return; shops.push({ country, s: await new Session(o.url, country === "EG" ? DEMO.merchant : `store-${country.toLowerCase()}0@demo.daffa.example`).signIn() }); await wait(7_600); }
  })().catch((e: unknown) => { if (!over) say(`Some accounts could not sign in: ${(e as Error).message}`, "تعذّر دخول بعض الحسابات"); });
  let bad = 0;
  for (let n = 0; !over && Date.now() < ends; n++) {
    const t0 = Date.now(), jobs: Promise<unknown>[] = riders.map((r) => ride(r, o.speed).catch((e: unknown) => { r.stale = true; if (e instanceof Fail && e.status < 500 && e.status !== 0) return; throw e; }));
    if (n % 8 === 0) jobs.push(admin.call("POST", "/ops/simulation", { seconds: 60 }));
    if (n % 6 === 3) jobs.push(office(ops, finance, mine));
    if (n % 7 === 5 && shops.length) { const m = shops[(n / 7 | 0) % shops.length]!; if (riders.filter((r) => r.country === m.country).some((r) => r.load < 3)) jobs.push(shop(m)); }
    const broken = (await Promise.allSettled(jobs)).filter((x) => x.status === "rejected");
    bad = broken.length ? bad + 1 : 0; if (broken.length && bad === 1) say(`Server hiccup: ${((broken[0] as PromiseRejectedResult).reason as Error).message}`, "تعثّر الخادم، نعيد المحاولة");
    if (bad > 10) { await close(["The server stopped answering", "الخادم لا يستجيب"]); process.exit(1); }
    await wait(Math.max(200, TICK - (Date.now() - t0)));
  }
  if (!over) await close(["Time is up", "انتهى الوقت"]);
  await Promise.race([arrivals, wait(1_000)]); process.exit(0);
}
main().catch(async (e: unknown) => { if (over) return; console.error(e instanceof Fail ? `\n${e.message}\nتعذّر تشغيل المحاكاة.\n` : e); await close(["Stopping after an error", "نتوقف بعد خطأ"]); process.exit(1); });
