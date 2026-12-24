import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { AndroidImportance } from "expo-notifications";
import { Platform } from "react-native";
import { tokens } from "@/contract/tokens";
import { api } from "./api";
import { say } from "./i18n";
import { createStore } from "./store";

const saved = createStore<{ token: string | null }>({ token: null }, "daffa.push");
const projectId = (Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined)?.eas?.projectId;
/** Push needs a real phone and the owner's Expo project. Without them the inbox and live stream still work. */
export const pushAvailable = Platform.OS !== "web" && Device.isDevice && !!projectId;
Notifications.setNotificationHandler({ handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }) });

export async function pushAllowed() { return pushAvailable && (await Notifications.getPermissionsAsync()).granted; }
export async function enablePush(ask = true): Promise<boolean> {
  if (!pushAvailable) return false;
  if (Platform.OS === "android") await Notifications.setNotificationChannelAsync("default", { name: say("الشحنات والعروض", "Parcels and offers"), importance: AndroidImportance.HIGH, lightColor: tokens.light.carbon });
  const p = ask ? await Notifications.requestPermissionsAsync() : await Notifications.getPermissionsAsync(); if (!p.granted) return false;
  const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await api("POST", "/push-tokens", { body: { token, platform: Platform.OS } }); saved.set({ token }); return true;
}
/** Called before signing out, while the session can still authorise it. */
export async function disablePush() { await saved.load(); const { token } = saved.get(); if (token) await api("DELETE", `/push-tokens/${encodeURIComponent(token)}`).catch(() => undefined); saved.set({ token: null }); }
/** Also catches the tap that started the app. */
export function onPushOpened(go: () => void) { const s = Notifications.addNotificationResponseReceivedListener(() => { Notifications.clearLastNotificationResponse(); go(); }); if (Notifications.getLastNotificationResponse()) { Notifications.clearLastNotificationResponse(); go(); } return () => s.remove(); }
