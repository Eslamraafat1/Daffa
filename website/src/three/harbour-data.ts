/** What the page and the harbour scene agree on. No 3D library here, so dashboards can load it at once. */

/** The working harbour on top of the dashboards. Every box, vehicle and jump in it comes from a real number; only the sea, the ship and the weather are scenery. */
export type Wheels = "bike" | "car" | "van";
export type HarbourState = { /** Boxes standing at each stop, and how many of them are in trouble. */ stock: number[]; stuck: number[]; /** One vehicle on the road for each entry. */ fleet: Wheels[]; /** The stop the camera leans towards, or -1. */ focus: number; /** Goes up by one at a stop each time something happens there. */ beats: number[] };
export type Phase = "dawn" | "day" | "dusk" | "night";
export const phaseAt = (hour: number): Phase => (hour < 5 || hour >= 19 ? "night" : hour < 8 ? "dawn" : hour < 16 ? "day" : "dusk");
export const SKY: Record<Phase, { sky: string; sea: string; quay: string; ink: string; sun: [number, number, number]; light: string; power: number }> = {
  dawn: { sky: "#FFE3DA", sea: "#6F86E8", quay: "#F6EDE6", ink: "#11153A", sun: [-14, 7, 8], light: "#FFC7A6", power: 3 }, day: { sky: "#DCE6FF", sea: "#2536D9", quay: "#F3F5FA", ink: "#11153A", sun: [-9, 13, 8], light: "#FFE9C9", power: 3.1 },
  dusk: { sky: "#FFD9B8", sea: "#3442C4", quay: "#F7E8DA", ink: "#11153A", sun: [14, 6, 8], light: "#FFB27A", power: 3.2 }, night: { sky: "#0F1336", sea: "#18207A", quay: "#2A3268", ink: "#EEF0FF", sun: [-10, 12, 8], light: "#C3CAFF", power: 3.6 },
};
export const STOPS = { ops: ["pyramid", "tower", "towers", "wind", "dhow", "mosque", "dome"], merchant: ["shop", "helm", "crane", "tower", "block", "home"] } as const;
/** At most this many boxes stand at a stop. Beyond it one box stands for several parcels, and the page says how many. */
export const PILE = 18;
export const perBox = (stock: number[]) => Math.max(1, Math.ceil(Math.max(0, ...stock) / PILE));
export const MAX_FLEET = 12;
