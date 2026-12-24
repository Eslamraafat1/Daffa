import { hasPermission, here } from "./gps";
/** Where a step happened, if the phone already knows. Never asks for permission and never holds the driver up. */
export async function spot(): Promise<{ lat?: number; lng?: number }> {
  try { if (!(await hasPermission())) return {}; return (await Promise.race([here(), new Promise<null>((r) => setTimeout(() => r(null), 1500))])) ?? {}; } catch { return {}; }
}
