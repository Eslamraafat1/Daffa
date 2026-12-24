import * as Location from "expo-location";
import * as TaskManager from "expo-task-manager";
import { tokens } from "@/contract/tokens";
import { say } from "@/lib/i18n";
import { clearPoints, report } from "./buffer";
import { toPoint, type Fix } from "./points";

const TASK = "daffa-shift";
/** Must be defined when the bundle loads: Android and iOS may wake the task before any screen exists. */
TaskManager.defineTask<{ locations: Fix[] }>(TASK, async ({ data, error }) => { if (error || !data?.locations.length) return; if (!(await report(data.locations.map(toPoint)))) await stopGps(); });

export type Permission = "granted" | "denied" | "blocked";
export async function hasPermission() { return (await Location.getForegroundPermissionsAsync()).granted; }
export async function askPermission(): Promise<Permission> { const p = await Location.requestForegroundPermissionsAsync(); return p.granted ? "granted" : p.canAskAgain ? "denied" : "blocked"; }
export async function here(): Promise<{ lat: number; lng: number } | null> {
  try { const p = (await Location.getLastKnownPositionAsync({ maxAge: 60_000 })) ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced })); return { lat: p.coords.latitude, lng: p.coords.longitude }; } catch { return null; }
}
/**
 * While-in-use permission is enough: the driver starts this from a visible screen, Android keeps it as a location
 * foreground service with a notification, and iOS shows its blue indicator. Background access is never requested.
 */
export async function startGps() {
  if (await Location.hasStartedLocationUpdatesAsync(TASK)) return;
  await clearPoints();
  await Location.startLocationUpdatesAsync(TASK, {
    accuracy: Location.Accuracy.High, timeInterval: 10_000, distanceInterval: 25, deferredUpdatesInterval: 10_000, pausesUpdatesAutomatically: false, showsBackgroundLocationIndicator: true, activityType: Location.ActivityType.AutomotiveNavigation,
    foregroundService: { notificationTitle: say("ورديتك مفتوحة", "Your shift is on"), notificationBody: say("دفّة تشارك موقعك حتى تنهي الوردية.", "Daffa shares your location until you end the shift."), notificationColor: tokens.light.carbon, killServiceOnDestroy: true },
  });
}
export async function stopGps() { if (await Location.hasStartedLocationUpdatesAsync(TASK).catch(() => false)) await Location.stopLocationUpdatesAsync(TASK); await clearPoints(); }
