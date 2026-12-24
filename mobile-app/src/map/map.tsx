import { Camera, GeoJSONSource, Layer, Map, Marker, type CameraRef } from "@maplibre/maplibre-react-native";
import { useEffect, useRef } from "react";
import { View } from "react-native";
import { useI18n } from "@/lib/i18n";
import { useTheme } from "@/ui/theme";
import { boundsOf } from "./line";
import { PinView } from "./pin";
import { useMapStyle } from "./style";
import type { MapProps } from "./types";
import { useDraw } from "./use-draw";

export function RouteMap({ pins, route, onPin, height, onCentre, centre, bottomInset = 0 }: MapProps) {
  const { c } = useTheme(), { t } = useI18n(), style = useMapStyle(), cam = useRef<CameraRef>(null), line = useDraw(route);
  const fitted = pins.filter((p) => p.kind !== "driver" || pins.length < 2), key = fitted.map((p) => p.id).join(), padding = { top: 44, left: 40, right: 40, bottom: 40 + bottomInset }, bounds = pins.length ? boundsOf(pins.map((p) => p.at)) : undefined;
  const latest = useRef({ bounds, padding }); useEffect(() => { latest.current = { bounds, padding }; });
  useEffect(() => { const { bounds: b, padding: p } = latest.current; if (b && !onCentre) cam.current?.fitBounds(b, { padding: p, duration: 600, easing: "ease" }); }, [key, onCentre]);
  return (
    <View style={height ? { height } : { flex: 1 }} accessibilityLabel={t("خريطة", "Map")}>
      <Map style={{ flex: 1 }} mapStyle={style} logo={false} attribution attributionPosition={{ bottom: 6 + bottomInset, right: 6 }} compass={false} touchPitch={false} touchRotate={false} androidView="texture" tintColor={c.carbon}
        onRegionDidChange={onCentre ? (e) => onCentre(e.nativeEvent.center as [number, number]) : undefined}>
        <Camera ref={cam} initialViewState={centre ? { center: centre, zoom: 14 } : bounds ? { bounds, padding } : undefined} maxZoom={17.5} />
        {route && route.length > 1 ? (
          <GeoJSONSource id="route" data={{ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: line } }}>
            <Layer id="route-case" type="line" layout={{ "line-cap": "round", "line-join": "round" }} paint={{ "line-color": c.surface, "line-width": 9 }} /><Layer id="route-ink" type="line" layout={{ "line-cap": "round", "line-join": "round" }} paint={{ "line-color": c.carbon, "line-width": 5 }} />
          </GeoJSONSource>
        ) : null}
        {pins.map((p) => <Marker key={p.id} id={p.id} lngLat={p.at} anchor="center" onPress={onPin ? () => onPin(p.id) : undefined}><PinView pin={p} /></Marker>)}
      </Map>
    </View>
  );
}
