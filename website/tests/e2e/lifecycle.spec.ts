import { expect, test, type APIRequestContext, type Browser } from "@playwright/test";
const PASS = "Daffa-demo-2026";
async function as(browser: Browser, email: string, baseURL: string): Promise<APIRequestContext> { const c = await browser.newContext({ baseURL, extraHTTPHeaders: { origin: baseURL } }), r = await c.request.post("/api/auth/sign-in/email", { data: { email, password: PASS } }); expect(r.ok(), await r.text()).toBeTruthy(); return c.request; }
const T = { ar: { store: "اسم المتجر", name: "اسمك", email: "البريد", pass: "كلمة المرور", phone: "الجوال" }, en: { store: "Store name", name: "Your name", email: "Email", pass: "Password", phone: "Mobile" } };
for (const l of ["ar", "en"] as const) test(`${l}: a new store ships an order and the money comes back`, async ({ page, browser, baseURL }) => {
  const base = baseURL!, mail = `store-${l}-${Date.now()}@example.com`, errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  // Sign up through the real form.
  await page.goto(`/${l}/sign-up`); await expect(page.getByLabel(T[l].store)).toBeVisible();
  await page.locator('[name="storeName"]').fill(l === "ar" ? "متجر الاختبار" : "Test store"); await page.locator('[name="name"]').fill(l === "ar" ? "هدى سالم" : "Hoda Salem"); await page.locator('[name="phone"]').fill(l === "ar" ? "01055501122" : "01055501133"); await page.locator('[name="email"]').fill(mail); await page.locator('[name="password"]').fill("a-long-password-26");
  await page.locator('form button[type="submit"]').click(); await page.waitForURL(`**/${l}/merchant`);
  // The first order needs a pickup address; the address book API is what the address form calls.
  const me = page.context().request, h = { origin: base }, adr = await me.post("/api/v1/addresses", { headers: h, data: { label: "Shop", contactName: "Hoda", phone: "01055501122", cityId: "cairo", line: "12 شارع التحرير، الدقي", lat: 30.0444, lng: 31.2357 } }); expect(adr.ok(), await adr.text()).toBeTruthy();
  await page.goto(`/${l}/merchant/orders/new`); await page.locator('[name="recipientName"]').fill("Mona Ali"); await page.locator('[name="recipientPhone"]').fill("01012345678"); await page.locator('select[name="cityId"]').selectOption("cairo"); await page.locator('[name="addressLine"]').fill("5 شارع النيل، الدور 2"); await page.locator('[name="contents"]').fill("Books"); await page.locator('[name="weight"]').fill("2"); await page.locator('[name="cod"]').fill("600");
  const made = page.waitForResponse((r) => r.url().endsWith("/api/v1/orders") && r.request().method() === "POST"); await page.getByRole("button", { name: l === "ar" ? "أكّد واطبع البوليصة" : "Confirm and print" }).first().click(); const res = await made; expect(res.status(), await res.text()).toBe(201); const o = (await res.json()) as { id: string; code: string; deliveryPin: string };
  // Dispatch chooses a driver by hand, as the board does.
  const ops = await as(browser, "dispatch@demo.daffa.example", base), fin = await as(browser, "finance@demo.daffa.example", base), drv = await as(browser, "driver@demo.daffa.example", base), did = (await (await drv.get("/api/v1/me")).json()).driver.id as string;
  const give = await ops.post(`/api/v1/ops/orders/${o.id}/assign`, { data: { driverId: did, force: true } }); expect(give.ok(), await give.text()).toBeTruthy();
  // The public page follows along without a login.
  const guest = await (await browser.newContext({ baseURL: base })).newPage(); await guest.goto(`/${l}/track/${o.code}`); await expect(guest.getByRole("heading", { level: 1 })).toHaveText(l === "ar" ? "أُسند لسائق" : "Assigned"); await expect(guest.locator("body")).not.toContainText("Mona");
  for (const to of ["picked_up", "in_transit", "out_for_delivery"]) { const r = await drv.post(`/api/v1/orders/${o.id}/move`, { data: { to } }); expect(r.ok(), await r.text()).toBeTruthy(); }
  const pin = (await (await me.get(`/api/v1/orders/${o.id}`)).json()).deliveryPin as string, end = await drv.post(`/api/v1/orders/${o.id}/move`, { data: { to: "delivered", proof: { type: "code", code: pin }, cashCollectedMinor: 60_000 } }); expect(end.ok(), await end.text()).toBeTruthy();
  await guest.reload(); await expect(guest.getByRole("heading", { level: 1 })).toHaveText(l === "ar" ? "تم التسليم" : "Delivered");
  // Finance counts the cash, then pays the store.
  const held = ((await (await fin.get("/api/v1/ops/cod")).json()) as { driverId: string; heldMinor: number; collections: { id: string }[] }[]).find((x) => x.driverId === did)!, dep = await fin.post("/api/v1/ops/cod/deposit", { data: { driverId: did, collectionIds: held.collections.map((x) => x.id), countedMinor: held.heldMinor } }); expect(dep.ok(), await dep.text()).toBeTruthy();
  const mid = (await (await me.get("/api/v1/me")).json()).merchant.id as string, w = (await (await me.get("/api/v1/merchant/wallet")).json()).readyMinor as number; expect(w).toBeGreaterThan(40_000); expect(w).toBeLessThan(60_000);
  const po = await fin.post("/api/v1/ops/payouts", { data: { party: "merchant", partyId: mid } }); expect(po.status(), await po.text()).toBe(201); const paid = await fin.post(`/api/v1/ops/payouts/${(await po.json()).id}/paid`, { data: { reference: `E2E-${l}` } }); expect(paid.ok()).toBeTruthy();
  await page.goto(`/${l}/merchant/wallet`); await expect(page.locator("main")).toContainText(`E2E-${l}`); expect((await (await me.get("/api/v1/merchant/wallet")).json()).readyMinor).toBe(0); expect(errors).toEqual([]);
});
