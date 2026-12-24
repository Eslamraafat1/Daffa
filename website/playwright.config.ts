import { defineConfig } from "@playwright/test";
const port = Number(process.env.E2E_PORT ?? 3100), baseURL = `http://localhost:${port}`;
/** Runs against the production build with its own throwaway database, so the demo data in .data/pg is never touched. */
export default defineConfig({
  testDir: "tests/e2e", workers: 1, fullyParallel: false, timeout: 90_000, retries: 0, reporter: [["list"]], expect: { timeout: 15_000 },
  use: { baseURL, channel: process.env.CI ? undefined : "chrome", viewport: { width: 1280, height: 860 }, trace: "retain-on-failure", timezoneId: "Africa/Cairo" },
  webServer: process.env.E2E_REUSE ? undefined : { command: "node tests/e2e/serve.mjs", url: `${baseURL}/api/v1/countries`, timeout: 180_000, reuseExistingServer: false, stdout: "ignore", stderr: "pipe" },
});
