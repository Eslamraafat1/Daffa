import { codeFrom } from "@/lib/code";
/** Tracking links sent by text open the parcel here. The website adds a language before the path; the app does not use it. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try { const code = codeFrom(path); if (code) return `/track/${code}`; const p = path.replace(/^[a-z]+:\/\/[^/]*/i, "").replace(/^\/(ar|en)(?=\/|$)/, ""); return p === "/track" ? p : "/"; } catch { return "/"; }
}
