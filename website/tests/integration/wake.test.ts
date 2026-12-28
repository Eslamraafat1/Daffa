import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { eq } from "drizzle-orm";
import { boot } from "./helpers";
import { getDb } from "@/server/db/client";
import * as s from "@/server/db/schema";
import { wake } from "@/server/wake";
beforeAll(boot); afterEach(() => { vi.unstubAllEnvs(); });
it("use of the site expires an old offer on serverless hosts, at most once per 15 seconds, and stays out of the way elsewhere", async () => {
  const db = await getDb(), [o] = await db.select().from(s.orders).limit(1), [d] = await db.select().from(s.drivers).limit(1), id = "off_wake_test", past = new Date(Date.now() - 60_000), t = Date.now(), status = async () => (await db.select().from(s.dispatchOffers).where(eq(s.dispatchOffers.id, id)))[0]!.status;
  await db.insert(s.dispatchOffers).values({ id, orderId: o!.id, driverId: d!.id, expiresAt: past, score: 1, reasons: [], toPickupM: 100 });
  expect(await wake(t)).toBe(false); expect(await status()).toBe("pending");
  vi.stubEnv("DAFFA_HEARTBEAT", "off"); expect(await wake(t)).toBe(true); expect(await status()).toBe("expired"); expect(await wake(t + 5000)).toBe(false); expect(await wake(t + 16_000)).toBe(true);
});
