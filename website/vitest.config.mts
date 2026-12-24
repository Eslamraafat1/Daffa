import { freemem } from "node:os"; // each integration file keeps a whole database in memory
import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";
export default defineConfig({
  resolve: { alias: { "server-only": fileURLToPath(new URL("./tests/stubs/empty.ts", import.meta.url)), "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["tests/{unit,integration}/**/*.test.ts"], environment: "node", env: { PGLITE_DIR: "memory://", NODE_ENV: "test" }, testTimeout: 60_000, hookTimeout: 120_000, maxWorkers: Math.min(3, Math.max(1, Math.floor(freemem() / 1.1e9))) },
});
