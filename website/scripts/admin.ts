/** Creates the first admin, or promotes an existing account. npm run admin -- you@example.com "Your name" */
import { existsSync, readFileSync } from "node:fs"; import { randomBytes } from "node:crypto"; import { hashPassword } from "better-auth/crypto"; import { and, eq } from "drizzle-orm";
if (existsSync(".env.local")) for (const l of readFileSync(".env.local", "utf8").split(/\r?\n/)) { const m = /^([A-Z0-9_]+)=(.*)$/.exec(l); if (m) process.env[m[1]!] ??= m[2]; }
(async () => {
  const email = (process.argv[2] ?? "").trim().toLowerCase(), name = process.argv[3] ?? "Admin"; if (!/^\S+@\S+\.\S+$/.test(email)) throw new Error('Usage: npm run admin -- you@example.com "Your name"');
  const { getDb, closeDb } = await import("../src/server/db/client"), s = await import("../src/server/db/schema"), db = await getDb(), id = () => `usr_${randomBytes(12).toString("base64url")}`;
  const [had] = await db.select().from(s.users).where(eq(s.users.email, email));
  if (had) { await db.update(s.users).set({ role: "admin" }).where(eq(s.users.id, had.id)); await db.delete(s.sessions).where(and(eq(s.sessions.userId, had.id))); console.log(`${email} is now an admin. Their password has not changed.`); }
  else { const uid = id(), pass = randomBytes(12).toString("base64url"); await db.transaction(async (tx) => { await tx.insert(s.users).values({ id: uid, name, email, emailVerified: true, role: "admin" }); await tx.insert(s.accounts).values({ id: id(), accountId: uid, providerId: "credential", userId: uid, password: await hashPassword(pass) }); }); console.log(`Admin created.\n  Email:    ${email}\n  Password: ${pass}\nSign in, then change it. This password is not shown again.`); }
  await closeDb(); process.exit(0);
})().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exit(1); });
