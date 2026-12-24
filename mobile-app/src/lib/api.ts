import { Platform } from "react-native";
import { API_ORIGIN } from "./config";
import { sessionHeaders } from "./auth";
import { ApiFail, NetworkFail } from "./fail";

type Opts = { body?: unknown; /** Idempotency key: the server runs this action once however often it arrives. */ key?: string; bytes?: Blob | ArrayBuffer; timeoutMs?: number };
export async function api<T>(method: "GET" | "POST" | "PUT" | "PATCH" | "DELETE", path: string, o: Opts = {}): Promise<T> {
  const stop = new AbortController(), timer = setTimeout(() => stop.abort(), o.timeoutMs ?? (o.bytes ? 60_000 : 15_000));
  let res: Response, text: string;
  try {
    res = await fetch(`${API_ORIGIN}/api/v1${path}`, {
      method, signal: stop.signal, credentials: Platform.OS === "web" ? "include" : "omit",
      headers: { accept: "application/json", ...(o.body !== undefined ? { "content-type": "application/json" } : o.bytes ? { "content-type": "application/octet-stream" } : {}), ...(o.key ? { "idempotency-key": o.key } : {}), ...sessionHeaders() },
      body: o.body !== undefined ? JSON.stringify(o.body) : (o.bytes as BodyInit | undefined),
    });
    text = await res.text();
  } catch { throw new NetworkFail(); } finally { clearTimeout(timer); }
  let data: unknown = null;
  try { data = text ? JSON.parse(text) : null; } catch { if (res.ok) throw new ApiFail(502, "bad_response", "Unreadable answer"); }
  if (!res.ok) { const e = (data as { error?: { code?: string; message?: string; fields?: Record<string, string> } } | null)?.error; throw new ApiFail(res.status, e?.code ?? "http", e?.message ?? `HTTP ${res.status}`, e?.fields); }
  return data as T;
}
/** Private files need the session, so images are requested with the same headers. */
export const fileSource = (key: string) => ({ uri: `${API_ORIGIN}/api/v1/files/${key}`, headers: sessionHeaders() });
