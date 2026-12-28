import { exportJWK, generateKeyPair, SignJWT } from "jose";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { brand } from "@/config/brand";
import { allowCron, useKeysForTest } from "@/server/cron";
describe("who may wake the heartbeat", () => {
  let mine: CryptoKey, other: CryptoKey; const claims = { repository: "owner/shop", ref: "refs/heads/main", event_name: "schedule" };
  beforeAll(async () => { const a = await generateKeyPair("RS256"); mine = a.privateKey; other = (await generateKeyPair("RS256")).privateKey; useKeysForTest({ keys: [{ ...(await exportJWK(a.publicKey)), kid: "k", alg: "RS256" }] }); });
  afterEach(() => { vi.unstubAllEnvs(); });
  const token = (c: object = {}, o: { key?: CryptoKey; aud?: string; iss?: string; exp?: string } = {}) => new SignJWT({ ...claims, ...c }).setProtectedHeader({ alg: "RS256", kid: "k" }).setIssuer(o.iss ?? "https://token.actions.githubusercontent.com").setAudience(o.aud ?? brand.url).setIssuedAt().setExpirationTime(o.exp ?? "5m").sign(o.key ?? mine);
  const ask = async (t?: string) => allowCron(new Request("http://x/", { headers: t ? { authorization: `Bearer ${t}` } : {} })).then(() => "yes", (e: { status: number }) => e.status);
  it("accepts the secret and nothing near it", async () => { vi.stubEnv("CRON_SECRET", "s3cret"); expect(await ask("s3cret")).toBe("yes"); expect(await ask("s3cres")).toBe(401); expect(await ask()).toBe(401); vi.stubEnv("CRON_SECRET", ""); expect(await ask("s3cret")).toBe(401); });
  it("accepts a scheduled run of our own repository only", async () => {
    vi.stubEnv("CRON_GITHUB_REPO", "owner/shop"); expect(await ask(await token())).toBe("yes");
    for (const t of [token({ repository: "stranger/shop" }), token({ ref: "refs/heads/x" }), token({ event_name: "pull_request" }), token({}, { key: other }), token({}, { aud: "https://other.example" }), token({}, { iss: "https://evil.example" }), token({}, { exp: "-1m" })]) expect(await ask(await t)).toBe(401);
    vi.stubEnv("CRON_GITHUB_REPO", ""); expect(await ask(await token())).toBe(401);
  });
});
