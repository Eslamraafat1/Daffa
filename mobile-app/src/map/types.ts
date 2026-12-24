import type { LngLat } from "./line";
export type Pin = { id: string; at: LngLat; kind: "pickup" | "dropoff" | "driver" | "area"; label?: string; name: string };
export type MapProps = { pins: Pin[]; /** Drawn in order, animated on first show. */ route?: LngLat[]; onPin?: (id: string) => void; height?: number; /** Choosing a place: the map moves under a fixed pin. */ onCentre?: (at: LngLat) => void; centre?: LngLat; bottomInset?: number };
