/** The server answered and said no. */
export class ApiFail extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fields: Record<string, string> = {}) { super(message); }
}
/** The request never got an answer: no signal, timeout, server unreachable. Safe to repeat with the same key. */
export class NetworkFail extends Error { constructor() { super("No connection"); } }

/** Would sending exactly the same thing again later make sense? */
export const isTemporary = (e: unknown) => e instanceof NetworkFail || (e instanceof ApiFail && (e.status >= 500 || e.status === 429 || e.status === 408 || e.code === "in_progress") && e.code !== "pin_locked");
