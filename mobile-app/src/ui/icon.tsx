import Svg, { Path } from "react-native-svg";
import { useI18n } from "@/lib/i18n";
import { useTheme, type Colors } from "./theme";

/** The website's icon set: 24px grid, square caps, one notch or fold per glyph like a cut waybill. */
const P = {
  parcel: "M3 7.5 12 3l9 4.5v9L12 21l-9-4.5zM3 7.5l9 4.5 9-4.5M12 12v9M7.5 5.2l9 4.6",
  route: "M5 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM19 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 17h7l-4-5 7-5",
  van: "M2 6h12v11H2zM14 10h4l4 4v3h-8M6.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17.5 19.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4z",
  car: "M3 16v-4l3-1 2-5h8l2 5 3 1v4zM7 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 18.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM7 11h10",
  bike: "M5.5 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18.5 19a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5.5 16 9 10h6l3.5 6M12 16l3-6-1-4h3M7 7h4v3",
  cash: "M2 6h20v12H2zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM5 9v0M19 15v0",
  wallet: "M3 6h15v3M3 6v13h18V9H3M16 14h2",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l4 2",
  pin: "M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.500C5 14.800 12 21 12 21zM12 12a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5z",
  phone: "M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4c0 1-1 2-2 2A17 17 0 0 1 3 5c0-1 1-2 2-2z",
  search: "M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5",
  close: "M5 5l14 14M19 5 5 19",
  check: "M4 12.500 9.500 18 20 6",
  plus: "M12 4v16M4 12h16",
  minus: "M4 12h16",
  arrow: "M4 12h16M13 5l7 7-7 7",
  chevron: "M9 5l7 7-7 7",
  down: "M5 9l7 7 7-7",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M5 19l2-2M17 7l2-2",
  moon: "M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z",
  bell: "M6 16V10a6 6 0 0 1 12 0v6l2 2H4zM10 21h4",
  user: "M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21v-3l4-3h8l4 3v3",
  store: "M3 9l2-5h14l2 5M3 9v11h18V9M3 9h18M8 20v-6h5v6M7 9v2M12 9v2M17 9v2",
  doc: "M5 3h10l4 4v14H5zM14 3v5h5M8 12h8M8 16h5",
  upload: "M12 16V4M7 9l5-5 5 5M4 17v3h16v-3",
  key: "M8 15a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12.500 10.500H22v4M18 10.500v3",
  chat: "M3 4h18v13H10l-5 4v-4H3zM7 9h10M7 13h6",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M5 19l3-3M16 8l3-3",
  copy: "M8 8h12v12H8zM16 8V4H4v12h4",
  eye: "M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2",
  shield: "M12 3l8 3v6c0 5-3.500 7.800-8 9-4.500-1.200-8-4-8-9V6zM8.500 12l2.500 2.500 4.500-5",
  alert: "M12 3 2 20h20zM12 9v5M12 17v0",
  back: "M4 9h11a5 5 0 0 1 0 10H8M8 4 3 9l5 5",
  returns: "M4 8h12a4 4 0 0 1 0 8H4M8 4 4 8l4 4M4 20h12",
  globe: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3.500 6 3.500 9s-.5 6-3.500 9c-3-3-3.500-6-3.500-9s.5-6 3.500-9z",
  layers: "M12 3l9 5-9 5-9-5zM3 12l9 5 9-5M3 16l9 5 9-5",
  scan: "M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M7 8v8M10 8v8M13 8v8M17 8v8",
  signature: "M3 18c3-9 6-13 7-11s-4 9-2 9 4-5 6-5 0 4 2 4 3-1 5-2M3 21h18",
  exit: "M10 4H4v16h6M9 12h12M16 7l5 5-5 5",
  home: "M3 11l9-8 9 8v10h-6v-6H9v6H3z",
  whatsapp: "M3 21l1.500-4.500A9 9 0 1 1 8 19.700zM8.500 8.500c0 4 3 7 7 7l1-2-2.500-1.200-1 1a7 7 0 0 1-2.800-2.800l1-1L10 7z",
  hand: "M8 12V5a1.500 1.500 0 0 1 3 0v6M11 10V4a1.500 1.500 0 0 1 3 0v7M14 11V6a1.500 1.500 0 0 1 3 0v8c0 4-2 7-6 7-3 0-4.500-1.500-6-4l-2-4c1-1.500 2.500-1 3.500.5L8 15",
  camera: "M3 7h4l2-3h6l2 3h4v13H3zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  share: "M12 15V3M7.5 7.500 12 3l4.500 4.500M5 11v10h14V11",
  navigate: "M12 2 4 21l8-4 8 4zM12 2v15",
  cloud: "M7 19h10a4.500 4.500 0 0 0 .5-9A6 6 0 0 0 6 9.500 4.800 4.800 0 0 0 7 19zM9 9l7 7",
  trash: "M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7M14 10v7",
  image: "M3 4h18v16H3zM3 16l5-5 5 5 3-3 5 5M16 9v0",
  torch: "M8 3h8v4l-2 3v11h-4V10L8 7zM8 7h8M12 13v2",
  calendar: "M4 5h16v16H4zM4 10h16M8 3v4M16 3v4",
  send: "M3 12 21 3l-6 18-4-7zM11 14 21 3",
  locate: "M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12zM12 2v4M12 18v4M2 12h4M18 12h4",
  menu: "M3 6h18M3 12h12M3 18h18",
} as const;
export type IconName = keyof typeof P;
/** Glyphs that point somewhere mirror in Arabic. */
const FLIP: readonly IconName[] = ["arrow", "chevron", "back", "returns", "exit", "send", "van"];
export function Icon({ name, size = 22, tone = "ink", color, weight = 1.9 }: { name: IconName; size?: number; tone?: keyof Colors; color?: string; weight?: number }) {
  const { c } = useTheme(), { rtl } = useI18n();
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden style={rtl && FLIP.includes(name) ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path d={P[name]} stroke={color ?? c[tone]} strokeWidth={weight} strokeLinecap="square" strokeLinejoin="miter" />
    </Svg>
  );
}
