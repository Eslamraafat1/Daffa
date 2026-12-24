import { Redirect, Stack } from "expo-router";
import { useMe } from "@/lib/data";
import { Lead, useTheme } from "@/ui/theme";
export default function SupportLayout() {
  const { data: me } = useMe(), { c } = useTheme(); if (me === null) return <Redirect href="/" />;
  return <Lead copy="carbon"><Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }} /></Lead>;
}
