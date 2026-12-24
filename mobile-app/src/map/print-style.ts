import type { StyleSpecification } from "@maplibre/maplibre-gl-style-spec";
export type MapStyle = StyleSpecification;
export type Inks = { paper: string; water: string; green: string; block: string; building: string; road: string; casing: string; ink: string; halo: string };

/** Reprints OpenFreeMap's Positron in Daffa's inks and labels it in the reader's language. The attribution stays with the sources. */
export function printStyle(style: MapStyle | undefined, k: Inks, lang: "ar" | "en"): MapStyle {
  if (!style) return { version: 8, sources: {}, layers: [{ id: "background", type: "background", paint: { "background-color": k.paper } }] };
  const name = ["coalesce", ["get", lang === "ar" ? "name:ar" : "name:en"], ["get", lang === "ar" ? "name" : "name_en"], ["get", "name"]];
  const layers = style.layers.filter((l) => !/shield|railway|aeroway|landcover_(ice|glacier)|boundary_disputed|highway-name-path/.test(l.id) && l.type !== "raster").map((l) => {
    const paint = { ...(l.paint as Record<string, unknown> | undefined) }, layout = { ...(l.layout as Record<string, unknown> | undefined) };
    if (l.type === "background") paint["background-color"] = k.paper;
    if (l.type === "fill") { paint["fill-color"] = /water/.test(l.id) ? k.water : /park|wood/.test(l.id) ? k.green : /building/.test(l.id) ? k.building : /residential/.test(l.id) ? k.block : k.paper; delete paint["fill-outline-color"]; }
    if (l.type === "line") paint["line-color"] = /waterway/.test(l.id) ? k.water : /casing|path|boundary|subtle/.test(l.id) ? k.casing : k.road;
    if (l.type === "symbol") { paint["text-color"] = k.ink; paint["text-halo-color"] = k.halo; paint["text-halo-width"] = 1.4; if (/label|name/.test(l.id)) layout["text-field"] = name; }
    return { ...l, paint, layout } as MapStyle["layers"][number];
  });
  return { ...style, layers };
}
