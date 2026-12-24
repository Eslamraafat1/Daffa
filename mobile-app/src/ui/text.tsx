import { Children, type ReactNode } from "react";
import { Platform, StyleSheet, Text, type TextProps, type TextStyle } from "react-native";
import { isArabic, iso, useI18n } from "@/lib/i18n";
import { useTheme, type Colors } from "./theme";

export const FONT = { display: "Alexandria-ExtraBold", displayMid: "Alexandria-SemiBold", ar: "PlexArabic", arMid: "PlexArabic-Medium", arBold: "PlexArabic-SemiBold", en: "Plex", enMid: "Plex-Medium", enBold: "Plex-SemiBold", print: "Handjet" } as const;
type Kind = "hero" | "title" | "head" | "body" | "small" | "label" | "print";
/** size, Arabic line height, Latin line height. Arabic marks and descenders need the extra room. */
const SIZE: Record<Kind, [number, number, number]> = { hero: [38, 60, 42], title: [27, 44, 32], head: [18, 31, 25], body: [16, 27, 24], small: [14, 23, 20], label: [12.5, 20, 17], print: [20, 24, 22] };
const flat = (n: ReactNode) => Children.toArray(n).filter((x) => typeof x === "string" || typeof x === "number").join("");

export type TProps = Omit<TextProps, "style"> & { kind?: Kind; tone?: keyof Colors; weight?: "regular" | "mid" | "bold"; size?: number; center?: boolean; end?: boolean; style?: TextStyle | (TextStyle | undefined | false)[] };
export function T({ kind = "body", tone = kind === "label" || kind === "small" ? "inkMuted" : "ink", weight, size, center, end, style, children, ...p }: TProps) {
  const { c } = useTheme(), { rtl } = useI18n(), ar = isArabic(flat(children)) || (rtl && !/[A-Za-z]/.test(flat(children)));
  const [s, la, le] = SIZE[kind], k = (size ?? s) / s, display = kind === "hero" || kind === "title" || kind === "head", w = weight ?? (kind === "label" ? "mid" : "regular");
  const family = kind === "print" ? FONT.print : display ? (kind === "head" ? FONT.displayMid : FONT.display) : ar ? (w === "bold" ? FONT.arBold : w === "mid" ? FONT.arMid : FONT.ar) : w === "bold" ? FONT.enBold : w === "mid" ? FONT.enMid : FONT.en;
  return (
    <Text {...p} maxFontSizeMultiplier={p.maxFontSizeMultiplier ?? (display ? 1.35 : kind === "print" ? 1.4 : 2)}
      style={[st.base, { fontFamily: family, fontSize: size ?? s, lineHeight: Math.round((ar ? la : le) * k), color: c[tone], textAlign: center ? "center" : NATURAL(end), writingDirection: rtl ? "rtl" : "ltr" }, display && !ar && { letterSpacing: -0.035 * (size ?? s) }, style]}>
      {children}
    </Text>
  );
}
/** Native text swaps left and right in RTL by itself; the web build needs the logical value. */
const NATURAL = (end?: boolean): TextStyle["textAlign"] => (Platform.OS === "web" ? ((end ? "end" : "start") as TextStyle["textAlign"]) : end ? "right" : "left");
/** Printed data: codes, counters, phones, times. Always left to right. */
export function Print({ children, ...p }: Omit<TProps, "kind"> & { children: string | number }) { const s = String(children); return <T kind="print" {...p}>{isArabic(s) ? s : iso(s)}</T>; }
const st = StyleSheet.create({ base: { includeFontPadding: false } as TextStyle });
