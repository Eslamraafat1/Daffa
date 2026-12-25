import { useState } from "react";
import { useWindowDimensions, View } from "react-native";
import { fitSize } from "@/lib/fit";
import { T, type TProps } from "./text";

const SCALE = 1.35;
/** A sum in large print. It shrinks to its line and is never cut or wrapped; the web build has no `adjustsFontSizeToFit`. */
export function Amount({ children, size, kind = "hero", ...p }: Omit<TProps, "children" | "size"> & { children: string; size: number }) {
  const { width, fontScale } = useWindowDimensions(), [room, setRoom] = useState(width - 40);
  return <View style={{ alignSelf: "stretch" }} onLayout={(e) => setRoom(e.nativeEvent.layout.width)}><T kind={kind} size={fitSize(children, size, room, Math.min(fontScale, SCALE))} numberOfLines={1} maxFontSizeMultiplier={SCALE} {...p}>{children}</T></View>;
}
