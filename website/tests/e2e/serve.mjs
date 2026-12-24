/** Builds nothing: seeds a fresh database in .data/e2e, then starts the existing production build on it. */
import { spawn, spawnSync } from "node:child_process"; import { existsSync, rmSync } from "node:fs"; import path from "node:path";
const port = process.env.E2E_PORT ?? "3100", dir = path.resolve(".data/e2e"), url = `http://localhost:${port}`;
if (!existsSync(".next/BUILD_ID")) { console.error("Run `npm run build` first"); process.exit(1); }
rmSync(dir, { recursive: true, force: true });
const env = { ...process.env, PGLITE_DIR: dir, BETTER_AUTH_URL: url, TRUSTED_ORIGINS: url, DAFFA_ALLOW_LOCAL_DRIVERS: "true" }, bin = (p) => path.resolve("node_modules", p);
const s = spawnSync(process.execPath, [bin("tsx/dist/cli.mjs"), "--conditions=react-server", "scripts/setup.ts"], { env: { ...env, NODE_ENV: "development" }, stdio: "inherit" }); if (s.status) process.exit(s.status);
const c = spawn(process.execPath, [bin("next/dist/bin/next"), "start", "-p", port], { env: { ...env, NODE_ENV: "production" }, stdio: "inherit" }); for (const k of ["SIGINT", "SIGTERM"]) process.on(k, () => c.kill()); c.on("exit", (x) => process.exit(x ?? 0));
