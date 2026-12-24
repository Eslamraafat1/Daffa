import { router } from "expo-router";
import { useEffect } from "react";
import type { Me } from "@/contract";
import { auth } from "@/lib/auth";
import { useMe } from "@/lib/data";
import { currentLang, prefs } from "@/lib/prefs";
import { useLive } from "@/lib/live";
import { disablePush, enablePush, onPushOpened } from "@/lib/push";
import { persister, queryClient } from "@/lib/query";
import { stopGps } from "@/location/gps";
import { api } from "@/lib/api";
import { clearDraft } from "@/lib/draft";
import { closeOutbox, openOutbox } from "@/queue";

/** Side effects that follow the signed-in account: queue, live stream, push, and stopping GPS when the shift is over. */
export function SessionEffects() {
  const { data: me } = useMe(), driver = me?.driver?.status === "approved" ? me.id : null;
  useLive(!!me);
  useEffect(() => { if (driver) void openOutbox(driver); }, [driver]);
  useEffect(() => { if (me) void enablePush(false).catch(() => undefined); }, [me]);
  useEffect(() => { if (me && !me.driver?.online) void stopGps(); }, [me]);
  useEffect(() => { if (me && me.locale !== currentLang()) void api("PATCH", "/me", { body: { locale: currentLang() } }).catch(() => undefined); }, [me]);
  useEffect(() => onPushOpened(() => router.push("/inbox")), []);
  return null;
}
/** Where this account belongs. */
export function homeOf(me: Me): "/merchant" | "/driver" | "/driver/apply" | "/setup" | "/staff" {
  if (["admin", "dispatcher", "finance"].includes(me.role)) return "/staff";
  if (me.role === "driver") return me.driver?.status === "approved" ? "/driver" : "/driver/apply";
  return me.merchant ? "/merchant" : "/setup";
}
export async function enter() { prefs.set({ onboarded: true }); await queryClient.fetchQuery({ queryKey: ["me"], staleTime: 0, queryFn: () => api<Me>("GET", "/me") }); router.dismissTo("/"); }
/** Leaves nothing personal behind on the phone. Unsent driver steps stay in that driver's own queue. */
export async function leave({ deleted = false } = {}) {
  await stopGps();
  if (!deleted) { const me = queryClient.getQueryData<Me>(["me"]); if (me?.driver?.online) await api("POST", "/driver/shift", { body: { online: false } }).catch(() => undefined); await disablePush(); }
  await auth.signOut().catch(() => undefined);
  closeOutbox(); clearDraft(); queryClient.clear(); await persister.removeClient(); queryClient.setQueryData(["me"], null);
  router.dismissTo("/");
}
