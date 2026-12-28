import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { customType } from "drizzle-orm/pg-core";
import { appSecret } from "../secret";

const MARK = "enc:v1:", keys = new Map<string, Buffer>();
const derive = (secret: string) => { let k = keys.get(secret); if (!k) keys.set(secret, (k = Buffer.from(hkdfSync("sha256", secret, "", "daffa/sealed-columns/v1", 32)))); return k; };
/** DATA_ENCRYPTION_KEY writes when it is set. The sign-in secret stays readable, so the separate key can be added later without losing anything. */
const ring = () => [process.env.DATA_ENCRYPTION_KEY, appSecret()].filter((x) => !!x).map((x) => derive(x!));

export function seal(value: unknown): string {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", ring()[0]!, iv), body = Buffer.concat([c.update(JSON.stringify(value), "utf8"), c.final()]);
  return MARK + Buffer.concat([iv, c.getAuthTag(), body]).toString("base64url");
}
export function unseal<T>(text: string): T | null {
  const b = Buffer.from(text.slice(MARK.length), "base64url");
  for (const k of ring()) { try { const d = createDecipheriv("aes-256-gcm", k, b.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) as T; } catch { /* try the next key */ } }
  // One unreadable account must not take the whole page down: it reads as "not set", and its owner enters it again.
  console.error("A sealed value could not be read. Were DATA_ENCRYPTION_KEY and BETTER_AUTH_SECRET both changed?"); return null;
}
/** A jsonb column whose content is encrypted before it leaves the server. Values written before sealing existed are still read. */
export const sealed = <T>(name: string) => customType<{ data: T; driverData: unknown }>({
  dataType: () => "jsonb", toDriver: (v) => JSON.stringify(seal(v)),
  fromDriver: (v) => { const x = typeof v === "string" && !v.startsWith(MARK) ? (JSON.parse(v) as unknown) : v; return (typeof x === "string" ? unseal<T>(x) : x) as T; },
})(name);
/** The same for a text column. A value that can no longer be read comes back empty, and signing with it fails instead of using a guess. */
export const sealedText = (name: string) => customType<{ data: string; driverData: string }>({
  dataType: () => "text", toDriver: (v) => seal(v), fromDriver: (v) => (v.startsWith(MARK) ? unseal<string>(v) : v) as string,
})(name);
