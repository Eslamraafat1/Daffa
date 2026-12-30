import { expect, test } from "@playwright/test";
/** The scroll films tell their story step by step, and lose nothing when motion is off. */
for (const [path, steps] of [["/about", 4], ["/pricing", 6], ["/how-it-works", 5], ["/services/same-day", 4], ["/coverage/egypt", 3], ["/app", 6]] as const) test(`film on ${path}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" }); await page.goto(`/ar${path}`); const film = page.locator("[data-film]").first();
  const to = (q: number) => film.evaluate((f, q) => { const r = f.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * q, behavior: "instant" }); }, q);
  for (let i = 0; i < steps; i++) { await to((i + 0.5) / steps); await expect(film.locator(`[data-beat="${i}"]`).first()).toHaveAttribute("data-at", "now"); await expect(film.locator('[data-at="now"]').first()).toBeVisible(); }
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.reload(); for (const b of await film.locator("[data-beat]").all()) await expect(b).toBeVisible();
});
test("moving the parcel changes who the engine picks", async ({ page }) => {
  await page.goto("/en/platform"); const box = page.getByRole("button", { name: "The parcel" }), says = page.locator("section", { has: box }).locator('[aria-live="polite"]').first(); await box.scrollIntoViewIfNeeded(); await expect(says).toContainText("Goes to"); const before = await says.textContent();
  await box.focus(); for (let i = 0; i < 16; i++) await page.keyboard.press("ArrowLeft"); for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowUp"); await expect(says).not.toHaveText(before!);
});
test("without a graphics card the story runs on pictures", async ({ page }) => {
  await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, get = P.getParameter; P.getParameter = function (k: number) { return k === 0x9246 ? "Google SwiftShader" : (get.call(this, k) as unknown); }; });
  await page.goto("/en/pricing"); const film = page.locator("[data-film]").first(); await film.scrollIntoViewIfNeeded(); await page.waitForTimeout(4000); await expect(page.locator("canvas")).toHaveCount(0); await expect(film.locator("img").first()).toBeVisible();
});
test("a scene that crawls gives its place back to the picture", async ({ page }) => {
  await page.addInitScript(() => { const P = WebGL2RenderingContext.prototype, get = P.getParameter, clear = P.clear; P.getParameter = function (k: number) { return k === 0x9246 ? "A card" : (get.call(this, k) as unknown); }; const w = window as unknown as { drew: number }; w.drew = 0; P.clear = function (m: number) { w.drew++; const t = performance.now(); while (performance.now() - t < 160); clear.call(this, m); }; const make = HTMLCanvasElement.prototype.getContext as (...a: unknown[]) => unknown; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, k: string, o?: object) { return make.call(this, k, { ...o, failIfMajorPerformanceCaveat: false }); } as never; });
  await page.goto("/en/pricing"); await page.locator("[data-film]").first().scrollIntoViewIfNeeded(); await page.waitForFunction(() => (window as unknown as { drew: number }).drew > 3, undefined, { timeout: 30_000 }); await expect(page.locator("canvas")).toHaveCount(0, { timeout: 30_000 });
});
