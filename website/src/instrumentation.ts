/** One heartbeat per server process. Serverless hosts use /api/v1/cron/tick instead (DAFFA_HEARTBEAT=off). */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs" || process.env.DAFFA_HEARTBEAT === "off" || process.env.NEXT_PHASE === "phase-production-build") return;
  const g = globalThis as unknown as { __daffaBeat?: NodeJS.Timeout };
  if (g.__daffaBeat) return;
  let busy = false;
  g.__daffaBeat = setInterval(async () => {
    if (busy) return; busy = true;
    try { const { tick } = await import("./server/services/dispatch"); await tick(); } catch (e) { console.error("[heartbeat]", e instanceof Error ? e.message : e); } finally { busy = false; }
  }, 3000);
  g.__daffaBeat.unref();
}
