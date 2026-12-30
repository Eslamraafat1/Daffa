import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { PAGES } from "../../src/lib/pages";
const KEY = PAGES.map((p) => p.path).filter((p) => !/^\/(help|blog|coverage|services)\/./.test(p)).concat("/coverage/saudi-arabia", "/services/same-day", "/blog/what-shipping-costs", "/help/create-your-first-order", "/no-such-page");
const watch = (page: import("@playwright/test").Page) => { const e: string[] = []; page.on("pageerror", (x) => e.push(x.message)); page.on("console", (m) => { if (m.type() === "error" && !/tiles\.openfreemap|Failed to load resource: (net|the server responded with a status of 404)/.test(m.text())) e.push(m.text()); }); return e; };
for (const l of ["ar", "en"] as const) {
  test.describe(l, () => {
    for (const p of KEY) test(`${l}${p || "/"} is accessible and fits a small phone`, async ({ page }) => {
      const err = watch(page); await page.emulateMedia({ reducedMotion: "reduce" }); await page.setViewportSize({ width: 360, height: 780 }); await page.goto(`/${l}${p}`);
      await expect(page.locator("h1")).toHaveCount(1); expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
      // The footer skips rendering while it is off screen and keeps its old colours until it is drawn, so draw it before measuring.
      for (const theme of ["light", "dark"]) { await page.emulateMedia({ colorScheme: theme as "light" | "dark" }); await page.evaluate(() => scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })); await page.waitForTimeout(300); const r = await new AxeBuilder({ page }).exclude(".maplibregl-map").analyze(); expect(r.violations.filter((v) => ["serious", "critical"].includes(v.impact ?? "")).map((v) => `${theme} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`)).toEqual([]); }
      expect(err).toEqual([]);
    });
    test(`${l}: contact letter is saved`, async ({ page }) => {
      await page.goto(`/${l}/contact`); await page.locator("main form button").click(); await expect(page.getByRole("alert").first()).toBeVisible();
      await page.locator('[name="name"]').fill("Sara"); await page.locator('main [name="email"]').fill("sara@example.com"); await page.locator('[name="message"]').fill("I would like to ship with you."); await page.locator("main form button").click(); await expect(page.getByRole("heading", { level: 2 }).filter({ hasText: l === "ar" ? "وصلتنا رسالتك" : "We've got your letter" })).toBeVisible();
    });
    test(`${l}: theme and language switches keep the page`, async ({ page }) => {
      await page.goto(`/${l}/pricing`); const before = await page.locator("html").getAttribute("data-theme"); await page.locator("header [data-theme-switch]").first().click(); await expect(page.locator("html")).not.toHaveAttribute("data-theme", before ?? "light"); await page.reload(); await expect(page.locator("html")).not.toHaveAttribute("data-theme", before ?? "light");
      await page.locator("header [data-lang-switch]").first().click(); await page.waitForURL(`**/${l === "ar" ? "en" : "ar"}/pricing`); await expect(page.locator("html")).toHaveAttribute("dir", l === "ar" ? "ltr" : "rtl");
    });
    test(`${l}: keyboard reaches the content and the palette`, async ({ page }) => {
      await page.goto(`/${l}/merchants`); await page.waitForTimeout(800); await page.keyboard.press("Tab"); await expect(page.locator(".skip")).toBeFocused(); await page.keyboard.press("Enter"); await expect(page.locator("#main")).toBeFocused();
      await page.keyboard.press("Control+k"); await expect(page.getByRole("dialog")).toBeVisible(); await page.keyboard.type(l === "ar" ? "الأسعار" : "Pricing"); await page.keyboard.press("Enter"); await page.waitForURL(`**/${l}/pricing`);
    });
    test(`${l}: price calculator and FAQ work`, async ({ page }) => {
      await page.goto(`/${l}/pricing`); const total = page.locator("[aria-live=polite] b.font-display").last(), a = await total.textContent(); await page.locator('input[type="range"]').first().fill("40"); await expect(total).not.toHaveText(a!);
      await page.locator("details summary").nth(1).click(); await expect(page.locator("details").nth(1)).toHaveAttribute("open", "");
    });
    test(`${l}: driver application`, async ({ page }) => {
      const mail = `driver-${l}-${Date.now()}@example.com`; await page.goto(`/${l}/sign-up/driver`); await page.locator('[name="name"]').fill("Karim Adel"); await page.locator('[name="email"]').fill(mail); await page.locator('[name="password"]').fill("a-long-password-26"); await page.locator('form button[type="submit"]').click(); await page.waitForURL(`**/${l}/welcome/driver**`);
      const r = await page.context().request.post("/api/v1/me/driver", { headers: { origin: new URL(page.url()).origin }, data: { country: "EG", cityId: "cairo", phone: l === "ar" ? "01155501122" : "01155501133", nationalId: "29001011234567", vehicle: "car", plate: "س ص ع 123", capacityKg: 60, agreed: true } }); expect(r.ok(), await r.text()).toBeTruthy();
    });
  });
}

test("the phone field keeps its text and focus while the page settles", async ({ page }) => {
  let go = () => {}; const wait = new Promise<void>((r) => { go = r; }); await page.route("**/api/v1/countries", async (r) => { await wait; await r.continue(); });
  const asked = page.waitForRequest("**/api/v1/countries"); await page.goto("/en/sign-up"); await asked; const phone = page.locator('[name="phone"]'); await phone.focus(); await phone.evaluate((e) => { (e as HTMLElement & { same?: boolean }).same = true; }); await page.keyboard.type("0105"); go(); await expect(page.getByText("+20", { exact: true }).first()).toBeVisible(); await page.keyboard.type("5501133");
  await expect(phone).toHaveValue("01055501133"); await phone.fill(""); await page.keyboard.type("+201055501133"); await expect(phone).toHaveValue("+201055501133"); expect(await phone.evaluate((e) => (e as HTMLElement & { same?: boolean }).same)).toBe(true);
});

test("the API page sends a real request and shows the answer", async ({ page }) => {
  await page.goto("/en/api-docs"); await page.getByRole("radio", { name: "Van" }).check({ force: true }); await expect(page.getByLabel("Request", { exact: true })).toContainText('"van"');
  const back = page.waitForResponse((r) => r.url().endsWith("/api/v1/quote")); await page.getByRole("button", { name: "Send it for real" }).click(); const j = (await (await back).json()) as { priceMinor: number };
  await expect(page.getByLabel("Response", { exact: true })).toContainText(String(j.priceMinor)); await expect(page.getByText("200", { exact: true })).toBeVisible();
});
