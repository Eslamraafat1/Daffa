/** Design tokens. Mirrored to the app by `npm run contract:sync`. Colour always means who. */
export const tokens = {
  light: {
    bg: "#F3F5FA", surface: "#FFFFFF", sunk: "#E7EAF4", ink: "#11153A", inkMuted: "#565B82",
    line: "#C9CEE3", carbon: "#2536D9", onCarbon: "#FFFFFF",
    yellow: "#FFD43B", pink: "#FFABC4", onCopy: "#11153A",
    ok: "#0B6B46", warn: "#8A5200", bad: "#B3202E",
  },
  dark: {
    bg: "#0B0E24", surface: "#141936", sunk: "#070919", ink: "#EEF0FF", inkMuted: "#A4A9D0",
    line: "#2C3360", carbon: "#8E9BFF", onCarbon: "#0B0E24",
    yellow: "#FFD95A", pink: "#FF9DBB", onCopy: "#11153A",
    ok: "#5FD6A2", warn: "#F2B45C", bad: "#FF8B93",
  },
} as const;
export type ThemeName = keyof typeof tokens;
