import { reloadAppAsync } from "expo";
import { getLocales } from "expo-localization";
import { I18nManager, Platform } from "react-native";
import type { Locale } from "@/contract/brand";
import { createStore } from "./store";

export type ThemePref = "system" | "light" | "dark";
type Prefs = { lang: Locale | null; theme: ThemePref; onboarded: boolean; locationExplained: boolean };
export const prefs = createStore<Prefs>({ lang: null, theme: "system", onboarded: false, locationExplained: false }, "daffa.prefs");

const deviceLang = (): Locale => (getLocales()[0]?.languageCode === "en" ? "en" : "ar");
export const currentLang = (): Locale => prefs.get().lang ?? deviceLang();

/** True when the native layout engine already runs in the direction this language needs. */
const directionMatches = (lang: Locale) => Platform.OS === "web" || I18nManager.isRTL === (lang === "ar");
export function applyDirection(lang: Locale): boolean {
  if (Platform.OS === "web") { document.documentElement.dir = lang === "ar" ? "rtl" : "ltr"; document.documentElement.lang = lang; return false; }
  if (directionMatches(lang)) return false;
  I18nManager.allowRTL(lang === "ar");
  I18nManager.forceRTL(lang === "ar");
  return true;
}
export const needsRestart = (lang: Locale) => !directionMatches(lang);
/** Android and iOS lay out in one direction per process, so changing it means starting the interface again. */
export async function setLang(lang: Locale) {
  prefs.set({ lang });
  if (applyDirection(lang)) { await new Promise((r) => setTimeout(r, 250)); await reloadAppAsync("Layout direction changed"); }
}
