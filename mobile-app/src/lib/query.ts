import AsyncStorage from "@react-native-async-storage/async-storage";
import { createAsyncStoragePersister } from "@tanstack/query-async-storage-persister";
import { focusManager, onlineManager, QueryClient } from "@tanstack/react-query";
import * as Network from "expo-network";
import { AppState, Platform } from "react-native";
import { ApiFail } from "./fail";

export const queryClient = new QueryClient({
  defaultOptions: {
    // Cached answers show at once, even offline, and refresh behind the scenes.
    queries: { staleTime: 10_000, gcTime: 7 * 86_400_000, networkMode: "offlineFirst", retry: (n, e) => !(e instanceof ApiFail && e.status < 500) && n < 2 },
    mutations: { networkMode: "always" },
  },
});
export const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: "daffa.cache", throttleTime: 1500 });
if (Platform.OS !== "web") {
  onlineManager.setEventListener((set) => { const s = Network.addNetworkStateListener((n) => set(!!n.isConnected && n.isInternetReachable !== false)); return () => s.remove(); });
  AppState.addEventListener("change", (s) => focusManager.setFocused(s === "active"));
}
