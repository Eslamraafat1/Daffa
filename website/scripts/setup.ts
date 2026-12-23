import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
if (!existsSync(".env.local")) { writeFileSync(".env.local", `# Local settings. Never commit this file. All variables are explained in ../HANDOVER.md\nBETTER_AUTH_SECRET=${randomBytes(32).toString("base64url")}\nNEXT_PUBLIC_SITE_URL=http://localhost:3000\n`); console.log("Created .env.local with a fresh secret"); }
for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) process.env[m[1]!] ??= m[2]; }
process.env.PGLITE_RELAXED = "1"; // faster bulk load; the running app keeps full durability
(async () => {
  const { migrateDb, closeDb, dbHandle } = await import("../src/server/db/client"), { seedReference, seedDemo } = await import("../src/server/seed"), { DEMO } = await import("../src/server/seed/data");
  const t = Date.now(); await migrateDb(); console.log(`Database ready (${(await dbHandle()).kind})`); await seedReference(); console.log("Countries, cities, zones and prices ready");
  if (process.env.NODE_ENV === "production" || process.argv.includes("--no-demo")) console.log("Demo data skipped");
  else { console.log("Adding demo data"); await seedDemo((m) => console.log(m)); console.log(`\nDemo sign-ins (password for all: ${DEMO.password})\n  admin      ${DEMO.ops[0][2]}\n  dispatcher ${DEMO.ops[1][2]}\n  finance    ${DEMO.ops[2][2]}\n  merchant   ${DEMO.merchant}\n  staff      ${DEMO.staff}\n  driver     ${DEMO.driver}\n  applicant  ${DEMO.applicant}`); }
  await closeDb(); console.log(`\nDone in ${((Date.now() - t) / 1000).toFixed(1)}s. Start with: npm run dev`); process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
