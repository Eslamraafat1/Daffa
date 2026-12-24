import "@/location/gps";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as SystemUI from "expo-system-ui";
import { useEffect, useState } from "react";
import { Platform, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { reloadAppAsync } from "expo";
import { SessionEffects } from "@/features/session";
import { applyDirection, currentLang, needsRestart, prefs } from "@/lib/prefs";
import { persister, queryClient } from "@/lib/query";
import { draft } from "@/lib/draft";
import { seen } from "@/lib/seen";
import { ToastHost } from "@/ui/overlay";
import { SplashHandOver } from "@/ui/splash";
import { ThemeRoot, useTheme } from "@/ui/theme";

export { ErrorBoundary } from "@/features/crash";
void SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 0, fade: false });

export default function Root() {
  const [fonts] = useFonts({
    "Alexandria-ExtraBold": require("@expo-google-fonts/alexandria/800ExtraBold/Alexandria_800ExtraBold.ttf"), "Alexandria-SemiBold": require("@expo-google-fonts/alexandria/600SemiBold/Alexandria_600SemiBold.ttf"),
    PlexArabic: require("@expo-google-fonts/ibm-plex-sans-arabic/400Regular/IBMPlexSansArabic_400Regular.ttf"), "PlexArabic-Medium": require("@expo-google-fonts/ibm-plex-sans-arabic/500Medium/IBMPlexSansArabic_500Medium.ttf"), "PlexArabic-SemiBold": require("@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold/IBMPlexSansArabic_600SemiBold.ttf"),
    Plex: require("@expo-google-fonts/ibm-plex-sans/400Regular/IBMPlexSans_400Regular.ttf"), "Plex-Medium": require("@expo-google-fonts/ibm-plex-sans/500Medium/IBMPlexSans_500Medium.ttf"), "Plex-SemiBold": require("@expo-google-fonts/ibm-plex-sans/600SemiBold/IBMPlexSans_600SemiBold.ttf"),
    Handjet: require("@expo-google-fonts/handjet/500Medium/Handjet_500Medium.ttf"),
  });
  const [settled, setSettled] = useState(false), [cached, setCached] = useState(false);
  useEffect(() => {
    void Promise.all([prefs.load(), draft.load(), seen.load()]).then(async () => {
      const lang = currentLang();
      // First launch in a language the system did not lay out for: set the direction, then start once more behind the splash.
      if (needsRestart(lang)) { applyDirection(lang); await reloadAppAsync("Layout direction"); return; }
      applyDirection(lang); setSettled(true);
    });
  }, []);
  const ready = fonts && settled && cached, lang = prefs.useValue((p) => p.lang) ?? currentLang();
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <PersistQueryClientProvider client={queryClient} persistOptions={{ persister, maxAge: 7 * 86_400_000, buster: "1", dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === "success" && q.queryKey[0] !== "track" } }} onSuccess={() => setCached(true)} onError={() => setCached(true)}>
          <ThemeRoot><View style={{ flex: 1 }} {...(Platform.OS === "web" ? { dir: lang === "ar" ? "rtl" : "ltr" } : {})}>{ready ? <App /> : null}</View><SplashHandOver ready={ready} /></ThemeRoot>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
function App() {
  const { c, dark } = useTheme(), base = dark ? DarkTheme : DefaultTheme;
  useEffect(() => { void SystemUI.setBackgroundColorAsync(c.bg); }, [c.bg]);
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, background: c.bg, card: c.surface, text: c.ink, primary: c.carbon, border: c.line } }}>
      <SessionEffects />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="index" options={{ animation: "none" }} />
        <Stack.Screen name="order/[id]" options={{ animation: "fade", animationDuration: 180 }} />
        <Stack.Screen name="sync" options={{ presentation: "modal" }} />
      </Stack>
      <ToastHost />
    </ThemeProvider>
  );
}
