import "server-only";
import { tick } from "./services/dispatch";
let last = 0, busy = false;
/** On serverless hosts nothing runs between requests, and the outside schedule comes only every few minutes. So use of the site moves dispatch along too:
    any API call and any open dashboard may wake it, at most once per 15 seconds in each process. Does nothing where the server has its own heartbeat. */
export async function wake(now = Date.now()) {
  if (process.env.DAFFA_HEARTBEAT !== "off" || busy || now - last < 15_000) return false;
  busy = true; last = now;
  try { await tick(); return true; } catch (e) { console.error("[wake]", e instanceof Error ? e.message : e); return false; } finally { busy = false; }
}
