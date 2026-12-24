import { expoClient } from "@better-auth/expo/client";
import { createAuthClient } from "better-auth/react";
import { phoneNumberClient } from "better-auth/client/plugins";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";
import { brand } from "@/contract/brand";
import { API_ORIGIN } from "./config";

/** Phones keep the session cookie in the Keychain / Keystore. A browser keeps its own HttpOnly cookie. */
const native = expoClient({ scheme: brand.scheme, storagePrefix: brand.scheme, cookiePrefix: brand.scheme, storage: SecureStore });
export const auth = createAuthClient({ baseURL: API_ORIGIN, basePath: "/api/auth", plugins: [phoneNumberClient(), ...(Platform.OS === "web" ? [] : [native])] as [ReturnType<typeof phoneNumberClient>] });

export function sessionHeaders(): Record<string, string> {
  if (Platform.OS === "web") return {};
  const cookie = (auth as unknown as { getCookie(): string }).getCookie();
  return cookie ? { cookie } : {};
}
