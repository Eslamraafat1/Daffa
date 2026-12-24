import "maplibre-gl/dist/maplibre-gl.css";
import * as gl from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { View } from "react-native";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/ui/theme";
import { boundsOf } from "./line";
import { PinView } from "./pin";
import { useMapStyle } from "./style";
import type { MapProps, Pin } from "./types";
import { useDraw } from "./use-draw";

if (typeof window !== "undefined") gl.setWorkerUrl("/vendor/maplibre-gl-worker.mjs");

export function RouteMap({ pins, route, onPin, height, onCentre, centre, bottomInset = 0 }: MapProps) {
  const { c } = useTheme(), { t } = useI18n(), style = useMapStyle(), box = useRef<HTMLDivElement>(null), line = useDraw(route), [map, setMap] = useState<gl.Map | null>(null), moved = useRef(onCentre);
  useEffect(() => { moved.current = onCentre; });
  const start = useRef({ style, centre, bounds: pins.length ? boundsOf(pins.map((p) => p.at)) : undefined, padding: { top: 44, left: 40, right: 40, bottom: 40 + bottomInset } });
  useEffect(() => {
    const s = start.current, m = new gl.Map({ container: box.current!, style: s.style, attributionControl: { compact: false }, dragRotate: false, maxZoom: 17.5, fadeDuration: 0, ...(s.centre ? { center: s.centre, zoom: 14 } : s.bounds ? { bounds: s.bounds, fitBoundsOptions: { padding: s.padding } } : {}) });
    m.touchZoomRotate.disableRotation(); m.on("moveend", () => { const p = m.getCenter(); moved.current?.([p.lng, p.lat]); }); setMap(m);
    return () => { setMap(null); m.remove(); };
  }, []);
  useEffect(() => { map?.setStyle(style, { diff: true }); }, [map, style]);
  const fitted = pins.filter((p) => p.kind !== "driver" || pins.length < 2).map((p) => p.id).join(), all = useRef(pins); useEffect(() => { all.current = pins; });
  useEffect(() => { if (map && all.current.length && !onCentre) map.fitBounds(boundsOf(all.current.map((p) => p.at)), { padding: start.current.padding, duration: 0 }); }, [map, fitted, onCentre]);
  useEffect(() => {
    if (!map || line.length < 2) return;
    const data = { type: "Feature" as const, properties: {}, geometry: { type: "LineString" as const, coordinates: line } };
    const draw = () => {
      const src = map.getSource<gl.GeoJSONSource>("route"); if (src) { void src.setData(data); return; }
      if (!map.isStyleLoaded()) return;
      map.addSource("route", { type: "geojson", data });
      for (const [id, color, width] of [["route-case", c.surface, 9], ["route-ink", c.carbon, 5]] as const) map.addLayer({ id, type: "line", source: "route", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": width } });
    };
    draw(); map.on("styledata", draw); map.on("idle", draw); return () => { map.off("styledata", draw); map.off("idle", draw); };
  }, [map, line, c]);
  return <View style={height ? { height } : { flex: 1 }} accessibilityLabel={t("خريطة", "Map")}><div ref={box} dir="ltr" style={{ position: "absolute", inset: 0 }} />{map ? pins.map((p) => <WebPin key={p.id} map={map} pin={p} onPin={onPin} />) : null}</View>;
}
function WebPin({ map, pin, onPin }: { map: gl.Map; pin: Pin; onPin?: (id: string) => void }) {
  const [el] = useState(() => document.createElement("div")), mk = useRef<gl.Marker | null>(null), [lng, lat] = pin.at;
  useEffect(() => { mk.current = new gl.Marker({ element: el }).setLngLat([0, 0]).addTo(map); return () => { mk.current?.remove(); }; }, [map, el]);
  useEffect(() => { mk.current?.setLngLat([lng, lat]); }, [lng, lat]);
  useEffect(() => { const go = () => onPin?.(pin.id); el.addEventListener("click", go); el.style.cursor = onPin ? "pointer" : ""; return () => el.removeEventListener("click", go); }, [el, onPin, pin.id]);
  return createPortal(<PinView pin={pin} />, el);
}
