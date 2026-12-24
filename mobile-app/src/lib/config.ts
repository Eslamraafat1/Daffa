import { Platform } from "react-native";
import { brand } from "@/contract/brand";
/** Where the API and the public website live. On the web build both are the page's own origin. */
export const SITE_URL = (process.env.EXPO_PUBLIC_API_URL || brand.url).replace(/\/$/, "");
export const API_ORIGIN = Platform.OS === "web" && typeof window !== "undefined" ? window.location.origin : SITE_URL;
export const trackUrl = (code: string, lang: string) => `${SITE_URL}/${lang}/track/${code}`;
