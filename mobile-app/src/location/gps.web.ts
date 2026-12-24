import { clearPoints, report } from "./buffer";
import { toPoint } from "./points";

let watch: number | null = null, last = 0;
export type Permission = "granted" | "denied" | "blocked";
const current = () => new Promise<GeolocationPosition>((res, rej) => navigator.geolocation.getCurrentPosition(res, rej, { timeout: 8000, maximumAge: 60_000 }));
export async function hasPermission() { return (await navigator.permissions.query({ name: "geolocation" })).state === "granted"; }
export async function askPermission(): Promise<Permission> { try { await current(); return "granted"; } catch (e) { return (e as GeolocationPositionError).code === 1 ? "blocked" : "granted"; } }
export async function here() { try { const p = await current(); return { lat: p.coords.latitude, lng: p.coords.longitude }; } catch { return null; } }
export async function startGps() {
  if (watch !== null) return;
  await clearPoints();
  watch = navigator.geolocation.watchPosition((p) => { if (Date.now() - last < 10_000) return; last = Date.now(); void report([toPoint({ coords: p.coords, timestamp: p.timestamp })]).then((on) => { if (!on) void stopGps(); }); }, () => undefined, { enableHighAccuracy: true });
}
export async function stopGps() { if (watch !== null) navigator.geolocation.clearWatch(watch); watch = null; await clearPoints(); }
