import { expect, test } from "@playwright/test";
/** The scroll films tell their story step by step, and lose nothing when motion is off. */
for (const [path, steps] of [["/about", 4], ["/pricing", 6], ["/how-it-works", 5], ["/services/same-day", 4], ["/coverage/egypt", 3]] as const) test(`film on ${path}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" }); await page.goto(`/ar${path}`); const film = page.locator("[data-film]").first();
  const to = (q: number) => film.evaluate((f, q) => { const r = f.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * q, behavior: "instant" }); }, q);
  for (let i = 0; i < steps; i++) { await to((i + 0.5) / steps); await expect(film.locator(`[data-beat="${i}"]`).first()).toHaveAttribute("data-at", "now"); await expect(film.locator('[data-at="now"]').first()).toBeVisible(); }
  await page.emulateMedia({ reducedMotion: "reduce" }); await page.reload(); for (const b of await film.locator("[data-beat]").all()) await expect(b).toBeVisible();
});
test("moving the parcel changes who the engine picks", async ({ page }) => {
  await page.goto("/en/platform"); const box = page.getByRole("button", { name: "The parcel" }), says = page.locator("section", { has: box }).locator('[aria-live="polite"]').first(); await box.scrollIntoViewIfNeeded(); await expect(says).toContainText("Goes to"); const before = await says.textContent();
  await box.focus(); for (let i = 0; i < 16; i++) await page.keyboard.press("ArrowLeft"); for (let i = 0; i < 8; i++) await page.keyboard.press("ArrowUp"); await expect(says).not.toHaveText(before!);
});
