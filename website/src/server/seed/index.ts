import "server-only";
import { eq, sql } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";
import { SERVICES, VEHICLES, type OrderStatus } from "@/contract";
import { getDb } from "../db/client";
import * as s from "../db/schema";
import { uid } from "../util";
import type { Actor } from "../services/core";
import { SYSTEM } from "../services/core";
import { createOrder, moveOrder } from "../services/orders";
import { assignManually, resequence } from "../services/dispatch";
import { createPayout, depositCash, generateInvoices, markPayoutPaid } from "../services/finance";
import { COUNTRIES, DEMO, PHONE, ruleFor } from "./data";

function prng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const ring = (lat: number, lng: number, r: number, n = 8, sq = 1.1): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2 + 0.3; return [Number((lng + Math.cos(a) * r * sq).toFixed(5)), Number((lat + Math.sin(a) * r).toFixed(5))]; });

/** Countries, cities, zones and prices. Needed in every environment and safe to run twice. */
export async function seedReference() {
  const db = await getDb();
  for (const c of COUNTRIES) {
    await db.insert(s.countries).values({ code: c.code, nameAr: c.ar, nameEn: c.en, currency: c.currency, taxBps: c.tax, timezone: c.tz, dialCode: c.dial, codLimitMinor: c.u * 5000, driverCashLimitMinor: c.u * 8000 }).onConflictDoNothing();
    await db.insert(s.cities).values(c.cities.map(([id, nameAr, nameEn, lat, lng]) => ({ id, countryCode: c.code, nameAr, nameEn, lat, lng }))).onConflictDoNothing();
    await db.insert(s.zones).values(c.cities.slice(0, 2).flatMap(([id, ar, en, lat, lng]) => [{ id: `zon_${id}_1`, cityId: id, nameAr: `${ar}: الوسط`, nameEn: `${en}: centre`, tier: 1, polygon: ring(lat, lng, 0.05) }, { id: `zon_${id}_2`, cityId: id, nameAr: `${ar}: الأحياء`, nameEn: `${en}: districts`, tier: 2, polygon: ring(lat, lng, 0.12) }, { id: `zon_${id}_3`, cityId: id, nameAr: `${ar}: الأطراف`, nameEn: `${en}: outskirts`, tier: 3, polygon: ring(lat, lng, 0.24) }])).onConflictDoNothing();
    await db.insert(s.pricingRules).values(SERVICES.flatMap((service) => VEHICLES.map((vehicle) => ({ id: `rule_${c.code}_${service}_${vehicle}`, countryCode: c.code, service, vehicle, ...ruleFor(c.u, service, vehicle) })))).onConflictDoNothing();
  }
}

export async function seedDemo(log: (m: string) => void = () => undefined, size: "full" | "small" = "full") {
  if (process.env.NODE_ENV === "production") throw new Error("Demo seeding refuses to run in production");
  const db = await getDb();
  const [had] = await db.select().from(s.users).where(eq(s.users.email, DEMO.merchant)); if (had) { log("Demo data already present, skipped"); return; }
  const rnd = prng(20261224), pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]!, hash = await hashPassword(DEMO.password); let phoneN = 1;
  const user = async (role: typeof s.users.$inferInsert.role, name: string, email: string, phone?: string) => { const id = uid("usr"); await db.insert(s.users).values({ id, name, email, emailVerified: true, role, isDemo: true, phoneNumber: phone, phoneNumberVerified: !!phone }); await db.insert(s.accounts).values({ id: uid("acc"), accountId: id, providerId: "credential", userId: id, password: hash }); return id; };
  for (const [role, name, email] of DEMO.ops) await user(role, name, email);
  const [admin] = await db.select().from(s.users).where(eq(s.users.email, DEMO.ops[0][2])), ops: Actor = { userId: admin!.id, role: "admin", merchantId: null, driverId: null };

  const countries = size === "small" ? COUNTRIES.slice(0, 2) : COUNTRIES; let dn = 0;
  for (const c of countries) {
    const merchants: { id: string; actor: Actor; adr: string }[] = [], drivers: { id: string; actor: Actor }[] = [], home = c.cities[0]!, jitter = (n: number, k: number) => Number((n + (rnd() - 0.5) * k).toFixed(5));
    for (const [i, name] of DEMO.stores[c.code].entries()) {
      const uidm = await user("merchant_owner", `${name}`, c.code === "EG" && i === 0 ? DEMO.merchant : `store-${c.code.toLowerCase()}${i}@demo.daffa.example`), id = uid("mer"), adr = uid("adr");
      await db.insert(s.merchants).values({ id, name, countryCode: c.code, phone: PHONE[c.code](phoneN++), isDemo: true }); await db.insert(s.merchantMembers).values({ merchantId: id, userId: uidm, role: "owner" });
      await db.insert(s.pickupAddresses).values({ id: adr, merchantId: id, label: "المخزن", contactName: "مسؤول التسليم", phone: PHONE[c.code](phoneN++), cityId: home[0], line: `${pick(DEMO.streets)}، ${home[1]}`, lat: jitter(home[3], 0.03), lng: jitter(home[4], 0.03), isDefault: true });
      merchants.push({ id, adr, actor: { userId: uidm, role: "merchant_owner", merchantId: id, driverId: null } });
      if (c.code === "EG" && i === 0) { const st = await user("merchant_staff", "موظف المتجر", DEMO.staff); await db.insert(s.merchantMembers).values({ merchantId: id, userId: st, role: "staff" }); }
    }
    for (let i = 0; i < (c.code === "EG" ? 5 : 2); i++) {
      const first = c.code === "EG" && i === 0, u = await user("driver", `${DEMO.driverNames[dn++ % DEMO.driverNames.length]} (تجريبي)`, first ? DEMO.driver : `driver-${c.code.toLowerCase()}${i}@demo.daffa.example`, PHONE[c.code](phoneN++)), id = uid("drv"), type = i % 4 === 3 ? "van" : i % 3 === 2 ? "bike" : "car";
      await db.insert(s.drivers).values({ id, userId: u, countryCode: c.code, cityId: home[0], status: "approved", nationalIdLast4: "0000", online: true, shiftStartedAt: new Date(), lat: jitter(home[3], 0.06), lng: jitter(home[4], 0.06), lastSeenAt: new Date(), idleSince: new Date(Date.now() - Math.floor(rnd() * 50) * 60_000), reliability: 780 + Math.floor(rnd() * 200), cashLimitMinor: c.u * 4000, isDemo: true });
      await db.insert(s.vehicles).values({ id: uid("veh"), driverId: id, type, plate: `TEST ${100 + dn}`, capacityKg: { bike: 25, car: 150, van: 800 }[type] }); drivers.push({ id, actor: { userId: u, role: "driver", merchantId: null, driverId: id } });
    }
    const paths: OrderStatus[][] = [];
    const full: OrderStatus[] = ["picked_up", "in_transit", "out_for_delivery", "delivered"], n = size === "small" ? 3 : c.code === "EG" ? 22 : 7;
    for (let i = 0; i < n; i++) paths.push(full);
    if (size === "full") paths.push([...full.slice(0, 3), "delivery_failed", "returning", "returned"], [...full.slice(0, 3), "delivery_failed"]);
    paths.push(full.slice(0, 3), full.slice(0, 2), full.slice(0, 1), [], []);
    const settled: string[] = [];
    for (const [i, path] of paths.entries()) {
      const m = merchants[i % merchants.length]!, d = drivers[i % Math.min(drivers.length, 2)]!, cod = rnd() < 0.7 ? Math.round(40 + rnd() * 160) * c.u : 0, days = path.at(-1) === "delivered" ? Math.floor(rnd() * 28) + 1 : 0;
      const o = await createOrder(m.actor, m.id, { pickupAddressId: m.adr, service: pick(["same_day", "same_day", "next_day", "scheduled"] as const), vehicle: "bike", recipientName: pick(DEMO.recipients), recipientPhone: PHONE[c.code](phoneN++), cityId: home[0], addressLine: `${Math.floor(rnd() * 90) + 1} ${pick(DEMO.streets)}`, lat: jitter(home[3], 0.13), lng: jitter(home[4], 0.13), contents: pick(DEMO.contents), weightG: 300 + Math.floor(rnd() * 3500), codMinor: cod, reference: `INV-${1000 + i}`, ...(c.code === "SA" ? { nationalAddress: `RHMA${2000 + i * 37}` } : {}), confirm: true }, { isDemo: true });
      if (i >= paths.length - 1) continue; // the last one stays in the queue
      await assignManually(ops, o.id, d.id, true);
      for (const to of path) await moveOrder(to === "returning" ? ops : d.actor, o.id, { to, ...(to === "delivered" ? { proof: { type: "code", code: o.deliveryPin! }, cashCollectedMinor: cod } : {}), ...(to === "delivery_failed" ? { reason: "no_answer" } : {}) });
      if (path.at(-1) === "delivered") {
        const created = new Date(Date.now() - days * 86_400_000 - Math.floor(rnd() * 8) * 3_600_000), at = (h: number) => new Date(created.getTime() + h * 3_600_000);
        await db.update(s.orders).set({ createdAt: created, assignedAt: at(0.2), pickedUpAt: at(1), deliveredAt: at(2 + rnd() * 4), updatedAt: at(6) }).where(eq(s.orders.id, o.id));
        await db.execute(sql`update order_events e set at = ${created.toISOString()}::timestamptz + (x.n * interval '50 minutes') from (select id, row_number() over (order by at, id) - 1 as n from order_events where order_id = ${o.id}) x where x.id = e.id`);
        if (days > 5) settled.push(o.id);
      }
    }
    for (const d of drivers) { const c2 = (await db.select().from(s.codCollections).where(eq(s.codCollections.driverId, d.id))).filter((x) => settled.includes(x.orderId)); if (c2.length) await depositCash(ops, d.id, c2.map((x) => x.id), c2.reduce((a, x) => a + x.amountMinor, 0)); await resequence(d.id); }
    if (settled.length) { const p = await createPayout(ops, "merchant", merchants[0]!.id).catch(() => null); if (p) await markPayoutPaid(ops, p.id, `DEMO-${c.code}-001`); }
    log(`  ${c.en}: ${paths.length} orders, ${drivers.length} drivers`);
  }
  const ap = await user("driver", "متقدّم جديد (تجريبي)", DEMO.applicant, PHONE.EG(phoneN++)), aid = uid("drv"); await db.insert(s.drivers).values({ id: aid, userId: ap, countryCode: "EG", cityId: "giza", status: "applied", nationalIdLast4: "1234", cashLimitMinor: 2_400_000, isDemo: true }); await db.insert(s.vehicles).values({ id: uid("veh"), driverId: aid, type: "car", plate: "TEST 999", capacityKg: 120 });
  const now = new Date(), prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1)); await generateInvoices(SYSTEM, prev.getUTCFullYear(), prev.getUTCMonth() + 1);
  await db.delete(s.notifications);
}
