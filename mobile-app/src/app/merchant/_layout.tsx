import { Redirect, Stack } from "expo-router";
import { useMe } from "@/lib/data";
import { Lead, useTheme } from "@/ui/theme";
export default function MerchantLayout() {
  const { data: me } = useMe(), { c } = useTheme();
  if (me === null) return <Redirect href="/" />;
  return <Lead copy="pink"><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}><Stack.Screen name="new" options={{ animation: "slide_from_bottom" }} /></Stack></Lead>;
}
