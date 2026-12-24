import { Redirect, Stack } from "expo-router";
import { useMe } from "@/lib/data";
import { Lead, useTheme } from "@/ui/theme";
export default function DriverLayout() {
  const { data: me } = useMe(), { c } = useTheme();
  if (me === null) return <Redirect href="/" />;
  return <Lead copy="yellow"><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}><Stack.Screen name="offer" options={{ presentation: "fullScreenModal", gestureEnabled: false, animation: "slide_from_bottom" }} /><Stack.Screen name="stop/[id]" options={{ animation: "fade", animationDuration: 180 }} /></Stack></Lead>;
}
