import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "@/lib/api";
import { ApiFail, isTemporary } from "@/lib/fail";
import { trim, type Point } from "./points";

const KEY = "daffa.points";
let points: Point[] | null = null, busy = false;
export async function clearPoints() { points = []; await AsyncStorage.removeItem(KEY); }
/** Sends what it can. Returns false once the server says the shift is over, so the caller stops the GPS. */
export async function report(fresh: Point[]): Promise<boolean> {
  points ??= JSON.parse((await AsyncStorage.getItem(KEY)) ?? "[]") as Point[];
  points = trim([...points, ...fresh]);
  if (busy) return true;
  busy = true;
  try {
    while (points.length) { const batch = points.slice(0, 100); await api("POST", "/driver/location", { body: { points: batch } }); points = points.slice(batch.length); }
  } catch (e) {
    if (e instanceof ApiFail && (e.code === "off_shift" || e.status === 401 || e.status === 403)) { await clearPoints(); return false; }
    if (!isTemporary(e)) points = [];
  } finally { busy = false; }
  await AsyncStorage.setItem(KEY, JSON.stringify(points));
  return true;
}
