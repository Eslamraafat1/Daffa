import { useQuery } from "@tanstack/react-query";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/ui/theme";
import { printStyle, type MapStyle } from "./print-style";

const URL_ = "https://tiles.openfreemap.org/styles/positron";
/** Until the style loads, and without signal, the map is a blank sheet: route and stops still draw on it. */
export function useMapStyle(): MapStyle {
  const { c, dark } = useTheme(), { lang } = useI18n();
  const q = useQuery({ queryKey: ["map-style"], staleTime: Infinity, queryFn: async () => { const r = await fetch(URL_); if (!r.ok) throw new Error("map style"); return (await r.json()) as MapStyle; } });
  return printStyle(q.data, { paper: c.bg, water: dark ? "#141A45" : "#CFD6F2", green: dark ? "#10152F" : "#E6EBEE", block: dark ? "#0F1330" : "#ECEFF7", building: dark ? "#161B3D" : "#E2E6F2", road: dark ? "#2A3163" : "#FFFFFF", casing: dark ? "#1A2048" : "#D3D9EB", ink: c.inkMuted, halo: c.bg }, lang);
}
