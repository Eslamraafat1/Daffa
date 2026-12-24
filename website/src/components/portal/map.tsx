"use client";
import "maplibre-gl/dist/maplibre-gl.css";
import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import type { Map as MapGl, Marker, GeoJSONSource, LngLatBoundsLike, StyleSpecification } from "maplibre-gl";
import { motionOn } from "@/lib/motion";
import { cn } from "@/lib/cn";
import { useL } from "./provider";

export type LngLat = [lng: number, lat: number];
export type MapRole = "merchant" | "driver" | "recipient" | "daffa";
export type MapMarker = { id: string; at: LngLat; role: MapRole; label: string; /** Dimmed, for example an offline driver. */ dim?: boolean; /** Small printed text beside the marker. */ tag?: string };
export type MapLine = { id: string; path: LngLat[]; /** Dashed for a planned leg, solid for one under way. */ dashed?: boolean; role?: MapRole };
export type MapArea = { id: string; ring: LngLat[]; label?: string; tone?: 1 | 2 | 3 | 4 };
export type MapProps = {
  label: string; markers?: MapMarker[]; lines?: MapLine[]; areas?: MapArea[]; className?: string;
  /** Used when there is nothing to fit. */ center?: LngLat; zoom?: number; /** Room kept free at the bottom, for a page that lays something over the map. */ bottom?: number; /** Refit whenever this value changes. Defaults to the set of marker ids. */ fitKey?: string;
  /** Makes the map a picker: click, tap or drag the pin. */ onPick?: (at: LngLat) => void; pickId?: string; onMarker?: (id: string) => void; onArea?: (id: string) => void;
};
const STYLE = { light: "https://tiles.openfreemap.org/styles/positron", dark: "https://tiles.openfreemap.org/styles/dark" };
const SERVED = ["EG", "SA", "AE", "OM", "BH", "KW", "QA"];
const SHAPE: Record<MapRole, { fill: string; ink: string; d: string }> = {
  merchant: { fill: "var(--pink)", ink: "#11153A", d: "M6 10l1.500-4h9L18 10v8H6zM6 10h12" }, driver: { fill: "var(--yellow)", ink: "#11153A", d: "M4 8h9v8H4zM13 11h4l3 3v2h-7M8 18a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3zM16.500 18a1.500 1.500 0 1 0 0-3 1.500 1.500 0 0 0 0 3z" },
  recipient: { fill: "var(--ink)", ink: "var(--bg)", d: "M5 12l7-6 7 6M7 11v7h10v-7" }, daffa: { fill: "var(--carbon)", ink: "var(--on-carbon)", d: "M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 3v4M12 17v4M3 12h4M17 12h4" },
};
const pinSvg = (role: MapRole) => `<svg viewBox="0 0 34 42" width="34" height="42" aria-hidden="true"><path d="M2 2h30v28H22l-5 10-5-10H2z" fill="${SHAPE[role].fill}" stroke="var(--surface)" stroke-width="2"/><g transform="translate(5 4)" fill="none" stroke="${SHAPE[role].ink}" stroke-width="1.9" stroke-linecap="square"><path d="${SHAPE[role].d}"/></g></svg>`;
const css = (v: string) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
const ROLE_LINE: Record<MapRole, string> = { merchant: "--pink", driver: "--yellow", recipient: "--ink", daffa: "--carbon" };
const linesGeo = (lines: MapLine[], dashed: boolean) => ({ type: "FeatureCollection" as const, features: lines.filter((x) => !!x.dashed === dashed && x.path.length > 1).map((x) => ({ type: "Feature" as const, properties: { color: css(ROLE_LINE[x.role ?? "daffa"]) }, geometry: { type: "LineString" as const, coordinates: x.path } })) });
const areasGeo = (areas: MapArea[]) => ({ type: "FeatureCollection" as const, features: areas.filter((a) => a.ring.length > 2).map((a) => ({ type: "Feature" as const, properties: { id: a.id, op: 0.08 + (a.tone ?? 1) * 0.05 }, geometry: { type: "Polygon" as const, coordinates: [[...a.ring, a.ring[0]!]] } })) });

/** Opens on the area to show, so no tiles are fetched for a place nobody looks at. */
function startView(markers: MapMarker[], center: LngLat, zoom: number) {
  if (markers.length < 2) return { center: markers[0]?.at ?? center, zoom };
  const x = markers.map((m) => m.at[0]), y = markers.map((m) => m.at[1]); return { bounds: [[Math.min(...x), Math.min(...y)], [Math.max(...x), Math.max(...y)]] as LngLatBoundsLike, fitBoundsOptions: { padding: 48, maxZoom: 14.5 } };
}
/** MapLibre on OpenFreeMap. Until tiles arrive, or if they never do, the same places are drawn to scale on ruled paper. */
export function MapView({ label, markers = [], lines = [], areas = [], className, center = [31.2357, 30.0444], zoom = 11, bottom = 72, fitKey, onPick, pickId, onMarker, onArea }: MapProps) {
  const { l, t } = useL(), { resolvedTheme } = useTheme(), box = useRef<HTMLDivElement>(null), map = useRef<MapGl | null>(null), gl = useRef<typeof import("maplibre-gl") | null>(null), marks = useRef(new Map<string, { m: Marker; el: HTMLElement; role: MapRole }>());
  const [state, setState] = useState<"loading" | "ready" | "off">("loading"), [styled, setStyled] = useState(0);
  const now = useRef({ markers, lines, areas, onPick, onMarker, onArea, pickId }); useEffect(() => { now.current = { markers, lines, areas, onPick, onMarker, onArea, pickId }; });
  const theme = resolvedTheme === "dark" ? "dark" : "light", key = fitKey ?? markers.map((m) => m.id).join();

  useEffect(() => {
    let dead = false, timer: ReturnType<typeof setTimeout> | undefined, m: MapGl | undefined; const held = marks.current;
    void (async () => {
      try {
        const g = await import("maplibre-gl"); if (dead || !box.current) return; gl.current = g;
        g.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).href);
        const r = await fetch(STYLE[theme], { signal: AbortSignal.timeout(9000) }); if (!r.ok) throw new Error("style"); const style = (await r.json()) as StyleSpecification; if (dead || !box.current) return;
        style.layers = style.layers.filter((x) => !x.id.includes("shield") && !(x.type === "fill" && x.paint?.["fill-pattern"])); for (const x of style.layers) if (x.type === "symbol" && JSON.stringify(x.layout?.["icon-image"] ?? "").includes("circle-11")) delete x.layout!["icon-image"];
        // Country names are printed only for the countries Daffa serves, so the seven stand out.
        for (const x of style.layers) if (x.type === "symbol" && x.id.includes("country")) x.filter = ["all", x.filter ?? true, ["in", ["get", "iso_a2"], ["literal", SERVED]]] as typeof x.filter;
        // Place names in the page language first; the map library shapes Arabic itself.
        for (const x of style.layers) if (x.type === "symbol" && x.layout?.["text-field"]) x.layout["text-field"] = l === "en" ? ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]] : ["coalesce", ["get", "name:ar"], ["get", "name"]];
        if (theme === "light") for (const x of style.layers) { if (x.type === "background") x.paint = { ...x.paint, "background-color": css("--bg") }; if (x.id === "water" && x.type === "fill") x.paint = { ...x.paint, "fill-color": "#CBD3EE" }; }
        else for (const x of style.layers) { if (x.type === "background") x.paint = { ...x.paint, "background-color": "#0F1330" }; if (x.id === "water" && x.type === "fill") x.paint = { ...x.paint, "fill-color": "#070919" }; }
        m = new g.Map({ container: box.current, style, ...startView(now.current.markers, center, zoom), attributionControl: false, cooperativeGestures: false, dragRotate: false, pitchWithRotate: false, fadeDuration: motionOn() ? 200 : 0,
          locale: { "NavigationControl.ZoomIn": t({ ar: "تكبير", en: "Zoom in" }), "NavigationControl.ZoomOut": t({ ar: "تصغير", en: "Zoom out" }), "Map.Title": label } });
        map.current = m; m.addControl(new g.AttributionControl({ compact: false }), l === "en" ? "top-left" : "top-right"); m.touchZoomRotate.disableRotation(); m.addControl(new g.NavigationControl({ showCompass: false }), l === "en" ? "top-right" : "top-left");
        m.on("click", (e) => { const s = now.current, a = s.onArea && m!.getLayer("p-area") ? m!.queryRenderedFeatures(e.point, { layers: ["p-area"] })[0] : undefined; if (a) s.onArea!(String(a.properties.id)); else s.onPick?.([Number(e.lngLat.lng.toFixed(6)), Number(e.lngLat.lat.toFixed(6))]); });
        timer = setTimeout(() => { if (!dead) setState((s) => (s === "ready" ? s : "off")); }, 12_000);
        m.on("load", () => {
          if (dead || !m) return; clearTimeout(timer); const c = css("--carbon"), empty = { type: "FeatureCollection" as const, features: [] };
          m.addSource("p-areas", { type: "geojson", data: empty }); m.addSource("p-solid", { type: "geojson", data: empty }); m.addSource("p-dash", { type: "geojson", data: empty });
          m.addLayer({ id: "p-area", type: "fill", source: "p-areas", paint: { "fill-color": c, "fill-opacity": ["get", "op"] } }); m.addLayer({ id: "p-area-l", type: "line", source: "p-areas", paint: { "line-color": c, "line-width": 1.6 } });
          for (const [id, dash] of [["p-solid", false], ["p-dash", true]] as const) m.addLayer({ id, type: "line", source: id, layout: { "line-cap": dash ? "butt" : "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 4.5, ...(dash ? { "line-dasharray": [1.6, 1.1] } : {}) } });
          setState("ready"); setStyled((n) => n + 1);
        });
      } catch { if (!dead) setState("off"); }
    })();
    return () => { dead = true; clearTimeout(timer); held.forEach((x) => x.m.remove()); held.clear(); m?.remove(); map.current = null; };
    // The map is rebuilt only for a new theme or language; everything else flows in through the effects below.
  }, [theme, l]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { const m = map.current; if (!m || state !== "ready") return; (m.getSource("p-solid") as GeoJSONSource | undefined)?.setData(linesGeo(lines, false)); (m.getSource("p-dash") as GeoJSONSource | undefined)?.setData(linesGeo(lines, true)); }, [lines, state, styled]);
  useEffect(() => { const m = map.current; if (!m || state !== "ready") return; (m.getSource("p-areas") as GeoJSONSource | undefined)?.setData(areasGeo(areas)); }, [areas, state, styled]);
  useEffect(() => {
    const m = map.current, g = gl.current; if (!m || !g || state !== "ready") return; const held = marks.current;
    for (const [id, x] of held) if (!markers.some((k) => k.id === id)) { x.m.remove(); held.delete(id); }
    for (const k of markers) {
      let x = held.get(k.id); if (x && x.role !== k.role) { x.m.remove(); held.delete(k.id); x = undefined; }
      if (!x) {
        const el = document.createElement(onMarker ? "button" : "div"); el.innerHTML = `${pinSvg(k.role)}<span class="p-tag"></span>`; el.style.cssText = "display:block;line-height:0;"; if (onMarker) { (el as HTMLButtonElement).type = "button"; el.addEventListener("click", (e) => { e.stopPropagation(); now.current.onMarker?.(k.id); }); } else el.setAttribute("role", "img");
        const drag = !!onPick && k.id === pickId, mk = new g.Marker({ element: el, anchor: "bottom", draggable: drag }).setLngLat(k.at).addTo(m); if (drag) { el.style.cursor = "grab"; mk.on("dragend", () => { const p = mk.getLngLat(); now.current.onPick?.([Number(p.lng.toFixed(6)), Number(p.lat.toFixed(6))]); }); }
        x = { m: mk, el, role: k.role }; held.set(k.id, x);
      } else {
        const from = x.m.getLngLat(), mk = x.m; if (from.lng !== k.at[0] || from.lat !== k.at[1]) { if (!motionOn() || k.role !== "driver") mk.setLngLat(k.at); else { const t0 = performance.now(), step = (n: number) => { const p = Math.min(1, (n - t0) / 900), e = 1 - (1 - p) ** 3; mk.setLngLat([from.lng + (k.at[0] - from.lng) * e, from.lat + (k.at[1] - from.lat) * e]); if (p < 1 && held.get(k.id)?.m === mk) requestAnimationFrame(step); }; requestAnimationFrame(step); } }
      }
      x.el.setAttribute("aria-label", k.label); x.el.title = k.label; x.el.style.opacity = k.dim ? "0.45" : "1";
      const tag = x.el.querySelector<HTMLElement>(".p-tag")!; tag.textContent = k.tag ?? ""; tag.style.cssText = k.tag ? "position:absolute;top:2px;inset-inline-start:36px;background:var(--ink);color:var(--bg);font:600 13px/1.5 var(--f-text);padding:0 6px;white-space:nowrap" : "display:none";
    }
  }, [markers, state, styled, onMarker, onPick, pickId]);
  useEffect(() => {
    const m = map.current, pts = [...now.current.markers.map((x) => x.at), ...now.current.areas.flatMap((a) => a.ring)]; if (!m || state !== "ready") return;
    if (!pts.length) { m.jumpTo({ center, zoom }); return; }
    if (pts.length === 1) { m.easeTo({ center: pts[0], zoom: Math.max(m.getZoom(), 13), duration: motionOn() ? 500 : 0 }); return; }
    const b: LngLatBoundsLike = [[Math.min(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1]))], [Math.max(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[1]))]];
    m.fitBounds(b, { padding: { top: 64, bottom, left: 48, right: now.current.markers.some((x) => x.tag) ? Math.min(190, m.getContainer().clientWidth * 0.24) : 48 }, maxZoom: 14.5, duration: motionOn() && styled > 1 ? 500 : 0 });
  }, [key, state, styled, center[0], center[1]]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={cn("relative isolate overflow-hidden bg-sunk", className)}>
      {state !== "ready" && <Paper {...{ markers, lines, areas }} off={state === "off"} onMarker={onMarker} />}
      <div ref={box} dir="ltr" role="region" aria-label={label} className={cn("absolute! inset-0 size-full transition-opacity duration-300", state === "loading" && "opacity-0", state === "off" && "hidden", onPick && "cursor-crosshair")} />
      {state === "off" && <p role="status" className="absolute inset-x-0 bottom-0 bg-surface/95 px-4 py-2.5 text-[.93rem]">{onPick ? t({ ar: "خريطة الشوارع غير متاحة الآن. اكتب العنوان بالتفصيل وسنستخدم مركز المدينة.", en: "The street map isn't available right now. Write the address in full and we'll use the city centre." }) : t({ ar: "خريطة الشوارع غير متاحة الآن. هذه المواقع بمقياسها الصحيح من دون شوارع.", en: "The street map isn't available right now. These are the same places, to scale, without the streets." })}</p>}
    </div>
  );
}
/** Same places, true proportions, no tiles. */
function Paper({ markers, lines, areas, off, onMarker }: { markers: MapMarker[]; lines: MapLine[]; areas: MapArea[]; off: boolean; onMarker?: (id: string) => void }) {
  const p = useMemo(() => {
    const pts = [...markers.map((m) => m.at), ...lines.flatMap((x) => x.path), ...areas.flatMap((a) => a.ring)]; if (!pts.length) return null;
    const k = Math.cos((pts[0]![1] * Math.PI) / 180), xs = pts.map((q) => q[0] * k), ys = pts.map((q) => q[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2, span = Math.max(0.01, Math.max(...xs) - Math.min(...xs), (Math.max(...ys) - Math.min(...ys)) * 1.5);
    return (q: LngLat): [number, number] => [50 + ((q[0] * k - cx) / span) * 70, 50 - ((q[1] - cy) / span) * 70 * 1.5];
  }, [markers, lines, areas]);
  return <div aria-hidden={!off} className={cn("ruled absolute inset-0", !off && "motion:animate-pulse")}>{p && <><svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full">{areas.map((a) => <polygon key={a.id} points={a.ring.map((q) => p(q).join()).join(" ")} fill="var(--carbon)" fillOpacity={0.08 + (a.tone ?? 1) * 0.05} stroke="var(--carbon)" vectorEffect="non-scaling-stroke" />)}{lines.map((x) => <polyline key={x.id} points={x.path.map((q) => p(q).join()).join(" ")} fill="none" stroke={`var(${ROLE_LINE[x.role ?? "daffa"]})`} strokeWidth="4" strokeDasharray={x.dashed ? "7 5" : undefined} vectorEffect="non-scaling-stroke" />)}</svg>{markers.map((m) => { const [x, y] = p(m.at), c = "absolute -translate-x-1/2 -translate-y-full leading-none", st = { left: `${x}%`, top: `${y}%`, opacity: m.dim ? 0.45 : 1 }; return onMarker && off ? <button key={m.id} type="button" aria-label={m.label} title={m.label} onClick={() => onMarker(m.id)} className={c} style={st} dangerouslySetInnerHTML={{ __html: pinSvg(m.role) }} /> : <span key={m.id} role={off ? "img" : undefined} aria-label={off ? m.label : undefined} title={m.label} className={c} style={st} dangerouslySetInnerHTML={{ __html: pinSvg(m.role) }} />; })}</>}</div>;
}
