import { useEffect, useMemo, useState } from "react";
import { useReducedMotion } from "react-native-reanimated";
import { sliceLine, type LngLat } from "./line";
/** Grows a line from its start over a second. A changed route draws again; a repeated one does not. */
export function useDraw(route: LngLat[] | undefined): LngLat[] {
  const still = useReducedMotion(), key = JSON.stringify(route ?? []), line = useMemo(() => JSON.parse(key) as LngLat[], [key]), [t, setT] = useState(still ? 1 : 0);
  useEffect(() => {
    if (still) return;
    let raf = 0; const from = Date.now(), step = () => { const p = Math.min(1, (Date.now() - from) / 1100); setT(1 - (1 - p) ** 3); if (p < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [key, still]);
  return useMemo(() => sliceLine(line, still ? 1 : t), [line, t, still]);
}
