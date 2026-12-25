import { afterEach, describe, expect, it, vi } from "vitest";
import { seal, unseal } from "@/server/db/seal";
const v = { kind: "bank", iban: "EG380019000500000000263180002" };
describe("sealed columns", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.restoreAllMocks(); });
  it("hides the value, and never writes the same text twice", () => { const a = seal(v); expect(a).not.toContain("2631"); expect(seal(v)).not.toBe(a); expect(unseal(a)).toEqual(v); });
  it("still reads old values after a separate key is added", () => { vi.stubEnv("BETTER_AUTH_SECRET", "one"); const old = seal(v); vi.stubEnv("DATA_ENCRYPTION_KEY", "two"); expect(unseal(old)).toEqual(v); const now = seal(v); vi.stubEnv("BETTER_AUTH_SECRET", "three"); expect(unseal(now)).toEqual(v); });
  it("reads as not set when the key is lost or the text was changed", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined); vi.stubEnv("BETTER_AUTH_SECRET", "one"); const a = seal(v), i = a.length - 9;
    expect(unseal(a.slice(0, i) + (a[i] === "A" ? "B" : "A") + a.slice(i + 1))).toBeNull(); vi.stubEnv("BETTER_AUTH_SECRET", "other"); expect(unseal(a)).toBeNull(); expect(log).toHaveBeenCalledTimes(2);
  });
});
