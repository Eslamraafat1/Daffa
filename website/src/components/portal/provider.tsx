"use client";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { MutationCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useLocale } from "next-intl";
import { MotionConfig } from "motion/react";
import type { Me } from "@/contract";
import { ApiFail, errText } from "@/lib/api";
import { LiveProvider } from "@/lib/live";
import { motionOn } from "@/lib/motion";
import type { L } from "@/lib/cn";
import { usePathname, useRouter } from "@/i18n/routing";
import { toast, Toasts } from "../shell/toast";

const MeCtx = createContext<{ me: Me; set: (m: Me) => void } | null>(null);
/** The signed-in person, already loaded by the server layout. */
export function useMe() { const c = useContext(MeCtx); if (!c) throw new Error("useMe needs <PortalProvider me>"); return c.me; }
export function useSetMe() { return useContext(MeCtx)!.set; }
/** `t({ ar, en })` picks the current language. */
export function useL() { const l = useLocale(); return { l, rtl: l !== "en", t: <T,>(x: L<T>): T => (l === "en" ? x.en : x.ar) }; }

/** React Query, live events, toasts and motion preference for one signed-in area. Without `me` it only provides queries. */
export function PortalProvider({ me, children }: { me?: Me; children: ReactNode }) {
  const l = useLocale(), router = useRouter(), path = usePathname(), [cur, setCur] = useState(me), [still, setStill] = useState(false);
  const [qc] = useState(() => new QueryClient({
    defaultOptions: { queries: { staleTime: 20_000, refetchOnWindowFocus: true, retry: (n, e) => n < 2 && !(e instanceof ApiFail && e.status >= 400 && e.status < 500) } },
    // Forms show their own field errors; everything else that fails says so once, here.
    mutationCache: new MutationCache({ onError: (e, _v, _c, m) => { if (!m.meta?.quiet && !(e instanceof ApiFail && Object.keys(e.fields).length)) toast(errText(e, document.documentElement.lang), true); } }),
  }));
  useEffect(() => { const f = () => setStill(!motionOn()); f(); addEventListener("daffa:motion", f); return () => removeEventListener("daffa:motion", f); }, []);
  useEffect(() => { if (!me) return; const f = () => router.replace(`/sign-in?next=/${l}${path}`); addEventListener("daffa:signed-out", f); return () => removeEventListener("daffa:signed-out", f); }, [me, l, path, router]);
  const body = <MotionConfig reducedMotion={still ? "always" : "never"}>{children}<Toasts /></MotionConfig>;
  return <QueryClientProvider client={qc}>{cur ? <MeCtx.Provider value={{ me: cur, set: setCur }}><LiveProvider>{body}</LiveProvider></MeCtx.Provider> : body}</QueryClientProvider>;
}
