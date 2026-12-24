import { createContext, use, type ReactNode } from "react";
import { useColorScheme, View, type ViewStyle, type StyleProp } from "react-native";
import { tokens } from "@/contract/tokens";
import { prefs } from "@/lib/prefs";

export type Colors = { [K in keyof (typeof tokens)["light"]]: string };
/** Which party a surface belongs to. Yellow is always the driver, pink the merchant, carbon Daffa. */
export type Copy = "yellow" | "pink" | "carbon";
type Theme = { c: Colors; dark: boolean; lead: Copy; copy: Copy | null };

/** Colours for things printed on a coloured copy. The same in light and dark: coloured paper does not change at night. */
const L = tokens.light;
const paper = (field: string, muted: string): Colors => ({ ...L, bg: field, surface: "#FFFFFF66", sunk: "#11153A14", ink: L.onCopy, inkMuted: muted, line: "#11153A40", carbon: "#1F2EC4", onCarbon: "#FFFFFF" });
const COPIES: Record<Copy, (base: Colors) => Colors> = {
  yellow: (b) => paper(b.yellow, "#3E3A22"), pink: (b) => paper(b.pink, "#4A2A3A"),
  carbon: (b) => ({ ...b, bg: L.carbon, surface: "#1B28A8", sunk: "#1B28A8", ink: "#FFFFFF", inkMuted: "#D9DDFF", line: "#FFFFFF4D", carbon: "#FFFFFF", onCarbon: "#1B28A8", ok: "#9CF0C8", warn: "#FFD43B", bad: "#FFC2C6" }),
};
const Ctx = createContext<Theme>({ c: tokens.light, dark: false, lead: "carbon", copy: null });
export const useTheme = () => use(Ctx);

export function ThemeRoot({ children }: { children: ReactNode }) {
  const pref = prefs.useValue((p) => p.theme), sys = useColorScheme(), dark = pref === "system" ? sys === "dark" : pref === "dark";
  return <Ctx value={{ c: dark ? tokens.dark : tokens.light, dark, lead: "carbon", copy: null }}>{children}</Ctx>;
}
/** Sets whose app this is: everything inside leads with that party's colour. */
export function Lead({ copy, children }: { copy: Copy; children: ReactNode }) { const t = useTheme(); return <Ctx value={{ ...t, lead: copy }}>{children}</Ctx>; }
/** A coloured copy. Text, icons and buttons inside pick up its ink. */
export function Field({ copy, style, children }: { copy?: Copy; style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const t = useTheme(), which = copy ?? t.lead, base = t.dark ? tokens.dark : tokens.light, c = COPIES[which](base);
  return <Ctx value={{ ...t, c, copy: which }}><View style={[{ backgroundColor: c.bg }, style]}>{children}</View></Ctx>;
}
/** Back to white paper inside a coloured field. */
export function Paper({ style, children }: { style?: StyleProp<ViewStyle>; children: ReactNode }) {
  const t = useTheme(), c = t.dark ? tokens.dark : tokens.light;
  return <Ctx value={{ ...t, c, copy: null }}><View style={[{ backgroundColor: c.surface, borderRadius: 3 }, style]}>{children}</View></Ctx>;
}
export const copyColor = (t: Theme, copy: Copy) => COPIES[copy](t.dark ? tokens.dark : tokens.light).bg;
