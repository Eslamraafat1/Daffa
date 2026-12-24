import { onlineManager, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Linking, Platform, View } from "react-native";
import { api } from "@/lib/api";
import type { DriverHome } from "@/lib/data";
import { errorText } from "@/lib/errors";
import { isTemporary } from "@/lib/fail";
import { say, useI18n } from "@/lib/i18n";
import { enablePush } from "@/lib/push";
import { createStore } from "@/lib/store";
import { askPermission, hasPermission, here, startGps, stopGps } from "@/location/gps";
import { Icon, type IconName } from "@/ui/icon";
import { Drawer, toast } from "@/ui/overlay";
import { Btn } from "@/ui/press";
import { T } from "@/ui/text";

/** GPS always stops at once. If the server could not be told, it is told when the signal returns. */
const ending = createStore<{ pending: boolean }>({ pending: false }, "daffa.shift-end");
const tellEnd = async () => { await api("POST", "/driver/shift", { body: { online: false } }); ending.set({ pending: false }); };

export function useShift(home: DriverHome | undefined) {
  const qc = useQueryClient(), { t } = useI18n(), [busy, setBusy] = useState(false), [ask, setAsk] = useState<"why" | "blocked" | null>(null), pending = ending.useValue((s) => s.pending), online = !!home?.online && !pending;
  const fresh = () => { void qc.invalidateQueries({ queryKey: ["home"] }); void qc.invalidateQueries({ queryKey: ["me"] }); void qc.invalidateQueries({ queryKey: ["route"] }); };
  useEffect(() => { void ending.load(); return onlineManager.subscribe((on) => { if (on && ending.get().pending) void tellEnd().then(fresh, () => undefined); }); /* one listener for the life of the screen */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // The app was closed mid-shift and opened again: pick the GPS back up while the screen is visible.
  useEffect(() => { if (online) void hasPermission().then((ok) => { if (ok) return startGps(); }).catch(() => undefined); }, [online]);
  async function start() {
    setAsk(null); setBusy(true);
    try {
      const p = await askPermission(); if (p !== "granted") { if (p === "blocked") setAsk("blocked"); else toast(t("لا تبدأ الوردية بلا موقع.", "A shift can't start without your location."), true); return; }
      await enablePush(true).catch(() => false);
      const at = await here(); await api("POST", "/driver/shift", { body: { online: true, ...(at ?? {}) } }); ending.set({ pending: false }); await startGps();
      qc.setQueryData<DriverHome>(["home"], (h) => (h ? { ...h, online: true, shiftStartedAt: h.shiftStartedAt ?? new Date().toISOString() } : h)); fresh();
    } catch (e) { toast(errorText(e), true); } finally { setBusy(false); }
  }
  async function stop() {
    setBusy(true); await stopGps();
    qc.setQueryData<DriverHome>(["home"], (h) => (h ? { ...h, online: false, shiftStartedAt: null } : h));
    try { await tellEnd(); fresh(); } catch (e) { if (isTemporary(e)) { ending.set({ pending: true }); toast(say("توقّف تتبّع موقعك. ننهي الوردية لدى دفّة حين تعود الإشارة.", "Your location is off. Daffa will close the shift when the signal is back.")); } else toast(errorText(e), true); } finally { setBusy(false); }
  }
  const change = async (on: boolean) => { if (!on) return stop(); if (await hasPermission()) return start(); setAsk("why"); };
  const why: [IconName, string][] = [["pin", t("نعرض عليك الطلبات القريبة منك.", "You get offers close to you.")], ["store", t("يرى التاجر أين وصلت شحنته معك.", "The merchant sees where their parcel is.")], ["lock", t("يتوقف التتبّع لحظة إنهاء الوردية، ولا نطلب موقعك خارجها.", "Tracking stops the moment you end the shift. We never ask for it outside one.")]];
  const sheets = (
    <>
      <Drawer open={ask === "why"} onClose={() => setAsk(null)} title={t("لماذا نحتاج موقعك؟", "Why we need your location")}>
        {why.map(([icon, text]) => <View key={icon} style={{ flexDirection: "row", gap: 14, alignItems: "flex-start" }}><Icon name={icon} size={26} tone="carbon" /><T style={{ flex: 1 }}>{text}</T></View>)}
        <T kind="small">{Platform.OS === "android" ? t("سيظهر إشعار ثابت طوال الوردية. اختر «أثناء استخدام التطبيق».", "A notification stays visible during the shift. Choose “While using the app”.") : t("اختر «أثناء استخدام التطبيق» في الرسالة التالية.", "Choose “While Using the App” in the next message.")}</T>
        <Btn label={t("تابع", "Continue")} onPress={() => void start()} /><Btn kind="bare" label={t("ليس الآن", "Not now")} onPress={() => setAsk(null)} />
      </Drawer>
      <Drawer open={ask === "blocked"} onClose={() => setAsk(null)} title={t("الموقع مغلق لتطبيق دفّة", "Location is off for Daffa")}>
        <T tone="inkMuted">{t("افتح إعدادات الهاتف، ثم الموقع، واختر «أثناء استخدام التطبيق».", "Open your phone's settings, then Location, and choose “While using the app”.")}</T>
        {Platform.OS === "web" ? null : <Btn label={t("افتح الإعدادات", "Open settings")} onPress={() => { setAsk(null); void Linking.openSettings(); }} />}
        <Btn kind="bare" label={t("إغلاق", "Close")} onPress={() => setAsk(null)} />
      </Drawer>
    </>
  );
  return { online, busy, change, sheets };
}
