import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

/** One paper-and-card diorama world, shared by the live scenes and the image renderer. */
export const INK = { paper: "#F3F5FA", sand: "#E9DFCB", card: "#FFFFFF", carbon: "#2536D9", deep: "#1B28A8", night: "#11153A", yellow: "#FFD43B", pink: "#FFABC4", road: "#C6CCE2", palm: "#4C6B4F", trunk: "#A98C66", glass: "#8E9BFF", kraft: "#D9B27C" };
export type Theme = "light" | "dark";
type Part = [geo: THREE.BufferGeometry, color: string];
export function rand(seed: number) { return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/** Merge coloured parts into one geometry with vertex colours: one draw call per object type. */
export function merge(parts: Part[]): THREE.BufferGeometry {
  const gs = parts.map(([g, c]) => { const n = (g.index ? g.toNonIndexed() : g.clone()) as THREE.BufferGeometry; n.deleteAttribute("uv"); n.deleteAttribute("uv1"); const col = new THREE.Color(c), k = n.getAttribute("position").count, a = new Float32Array(k * 3); for (let i = 0; i < k; i++) col.toArray(a, i * 3); n.setAttribute("color", new THREE.BufferAttribute(a, 3)); g.dispose(); return n; });
  const m = mergeGeometries(gs)!; gs.forEach((g) => g.dispose()); return m;
}
const box = (w: number, h: number, d: number, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y + h / 2, z);
const soft = (w: number, h: number, d: number, x = 0, y = 0, z = 0, r = 0.06) => new RoundedBoxGeometry(w, h, d, 3, r).translate(x, y + h / 2, z);
const cyl = (rt: number, rb: number, h: number, x = 0, y = 0, z = 0, s = 16) => new THREE.CylinderGeometry(rt, rb, h, s).translate(x, y + h / 2, z);
const wheel = (x: number, z: number, r = 0.17) => new THREE.CylinderGeometry(r, r, 0.12, 18).rotateX(Math.PI / 2).translate(x, r, z);

/** Things that can move on their own in a live scene. */
const tag = (g: THREE.BufferGeometry, kind: "vehicle" | "palm" | "boat") => { g.userData.kind = kind; return g; };
export const make = {
  /** Vehicles point along +X. */
  van: (body = INK.card, stripe = INK.carbon) => tag(merge([[soft(1.35, 0.82, 0.78, -0.18, 0.16), body], [soft(0.62, 0.56, 0.74, 0.72, 0.16, 0, 0.09), body], [box(0.3, 0.24, 0.755, 0.84, 0.46), INK.night], [box(1.36, 0.14, 0.79, -0.18, 0.4), stripe], [wheel(-0.55, 0.36), INK.night], [wheel(0.62, 0.36), INK.night], [wheel(-0.55, -0.36), INK.night], [wheel(0.62, -0.36), INK.night], [box(0.05, 0.08, 0.6, 1.03, 0.26), INK.yellow]]), "vehicle"),
  car: (body = INK.yellow) => tag(merge([[soft(1.35, 0.34, 0.68, 0, 0.16, 0, 0.1), body], [soft(0.74, 0.32, 0.6, -0.08, 0.46, 0, 0.1), body], [box(0.76, 0.18, 0.5, -0.08, 0.52), INK.night], [box(0.5, 0.18, 0.615, -0.08, 0.52), INK.night], [wheel(-0.42, 0.31, 0.15), INK.night], [wheel(0.42, 0.31, 0.15), INK.night], [wheel(-0.42, -0.31, 0.15), INK.night], [wheel(0.42, -0.31, 0.15), INK.night]]), "vehicle"),
  bike: (body = INK.pink) => tag(merge([[box(0.7, 0.09, 0.12, 0, 0.26), INK.night], [soft(0.36, 0.34, 0.34, -0.26, 0.42), body], [box(0.06, 0.42, 0.06, 0.3, 0.26), INK.night], [box(0.05, 0.05, 0.4, 0.27, 0.66), INK.night], [wheel(-0.32, 0, 0.17), INK.night], [wheel(0.36, 0, 0.17), INK.night], [cyl(0.1, 0.13, 0.36, 0.02, 0.36), INK.carbon], [new THREE.SphereGeometry(0.11, 12, 10).translate(0.04, 0.82, 0), body]]), "vehicle"),
  parcel: (s = 1, color = INK.kraft, tape = INK.carbon) => merge([[soft(s, s * 0.72, s, 0, 0, 0, 0.03 * s), color], [box(s * 0.16, s * 0.724, s * 1.004, 0, 0), tape], [box(s * 0.3, 0.012 * s, s * 0.22, s * 0.27, s * 0.722, s * 0.2), INK.card]]),
  palm: () => { const p: Part[] = [[cyl(0.045, 0.075, 1.25), INK.trunk]]; for (let i = 0; i < 8; i++) { const g = new THREE.ConeGeometry(0.1, 0.72, 4).scale(1, 1, 0.22).rotateZ(-Math.PI / 2 - 0.42).translate(0.33, -0.1, 0).rotateY((i / 8) * Math.PI * 2).translate(0, 1.29, 0); p.push([g, INK.palm]); } return tag(merge(p), "palm"); },
  /** Cairo block: flat roof, water tank, balconies. */
  block: (w: number, h: number, d: number, wall = INK.card, accent = INK.carbon) => { const p: Part[] = [[box(w, h, d), wall], [box(w + 0.05, 0.06, d + 0.05, 0, h), wall], [cyl(0.1, 0.1, 0.18, w * 0.22, h + 0.06, d * 0.1), INK.road]]; for (let y = 0.45; y < h - 0.25; y += 0.46) { for (let x = -w / 2 + 0.24; x < w / 2 - 0.1; x += 0.34) { p.push([box(0.14, 0.2, 0.02, x, y, d / 2), INK.night]); p.push([box(0.02, 0.2, 0.14, w / 2, y, (x / w) * d), INK.night]); } if (Math.round(y * 100) % 3 === 0) p.push([box(w * 0.4, 0.09, 0.14, -w * 0.12, y - 0.1, d / 2 + 0.06), accent]); } p.push([box(w * 0.7, 0.05, 0.2, 0, 0.36, d / 2 + 0.1), accent]); return merge(p); },
  tower: (h: number, color = INK.glass) => { const p: Part[] = []; const n = Math.max(3, Math.round(h / 0.5)); for (let i = 0; i < n; i++) { const s = 0.95 - (i / n) * 0.42; p.push([box(s, (h / n) * 0.86, s, 0, (i * h) / n), i % 3 === 1 ? INK.card : color]); p.push([box(s * 0.9, (h / n) * 0.14, s * 0.9, 0, (i * h) / n + (h / n) * 0.86), INK.night]); } p.push([cyl(0.012, 0.03, h * 0.18, 0, h), INK.night]); return merge(p); },
  mosque: (wall = INK.card, dome = INK.carbon) => merge([[box(1.5, 0.75, 1.3), wall], [cyl(0.42, 0.42, 0.18, 0, 0.75, 0, 28), wall], [new THREE.SphereGeometry(0.42, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.15, 1).translate(0, 0.93, 0), dome], [cyl(0.012, 0.012, 0.22, 0, 1.4), INK.yellow], [cyl(0.1, 0.13, 1.9, 0.95, 0, 0.5), wall], [cyl(0.17, 0.12, 0.12, 0.95, 1.3, 0.5), wall], [new THREE.ConeGeometry(0.12, 0.34, 16).translate(0.95, 2.07, 0.5), dome], [box(0.34, 0.5, 0.03, 0, 0, 0.65), INK.night], [box(0.16, 0.34, 0.03, -0.48, 0.18, 0.65), INK.night], [box(0.16, 0.34, 0.03, 0.48, 0.18, 0.65), INK.night]]),
  windTower: (wall = INK.sand) => merge([[box(1.1, 0.8, 1), wall], [box(0.42, 1.5, 0.42, 0.28, 0, 0.2), wall], [box(0.07, 0.4, 0.44, 0.18, 1.05, 0.2), INK.night], [box(0.07, 0.4, 0.44, 0.38, 1.05, 0.2), INK.night], [box(0.5, 0.06, 0.5, 0.28, 1.5, 0.2), wall], [box(0.22, 0.4, 0.03, -0.25, 0, 0.5), INK.carbon], [box(0.12, 0.16, 0.03, -0.42, 0.5, 0.5), INK.night], [box(0.12, 0.16, 0.03, 0, 0.5, 0.5), INK.night]]),
  shop: (awning = INK.pink, wall = INK.card) => { const p: Part[] = [[box(1.5, 1, 1), wall], [box(1.56, 0.08, 1.06, 0, 1), wall], [box(0.62, 0.5, 0.02, -0.3, 0.16, 0.51), INK.glass], [box(0.34, 0.66, 0.02, 0.42, 0, 0.51), INK.night]]; for (let i = 0; i < 7; i++) p.push([box(0.2, 0.04, 0.42, 0, 0, 0).rotateX(0.42).translate(-0.6 + i * 0.2, 0.74, 0.68), i % 2 ? INK.card : awning]); return merge(p); },
  dhow: () => { const hull = new THREE.CylinderGeometry(0.4, 0.12, 0.36, 4, 1).scale(2.1, 1, 0.8).rotateY(Math.PI / 4).translate(0, 0.18, 0), s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.95, 0.12), new THREE.Vector2(0.1, 1.45)]); return tag(merge([[hull, INK.trunk], [cyl(0.02, 0.025, 1.5, 0, 0.3), INK.trunk], [new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: false }).translate(-0.32, 0.5, 0), INK.card]]), "boat"); },
  pyramid: (s: number, color = INK.sand) => { const p: Part[] = []; const n = 9; for (let i = 0; i < n; i++) p.push([box(s * (1 - i / n), (s * 0.62) / n, s * (1 - i / n), 0, (i * s * 0.62) / n), color]); return merge(p); },
  container: (color = INK.carbon) => { const p: Part[] = [[box(2.4, 1.0, 1.0), color]]; for (let i = 0; i < 15; i++) p.push([box(0.06, 0.86, 1.03, -1.1 + i * 0.157, 0.07), color === INK.carbon ? INK.deep : color]); return merge(p); },
  /** Matte card figure. Nobody in particular. */
  person: (shirt = INK.carbon, skin = "#B98A63") => merge([[cyl(0.13, 0.17, 0.42, 0, 0.34, 0, 14), shirt], [box(0.1, 0.36, 0.12, -0.07, 0), INK.night], [box(0.1, 0.36, 0.12, 0.07, 0), INK.night], [new THREE.SphereGeometry(0.12, 18, 14).translate(0, 0.9, 0), skin], [new THREE.SphereGeometry(0.125, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2.4).translate(0, 0.915, 0), INK.night]]),
};
export const cardMaterial = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0, ...o });
export function disposeAll(o: THREE.Object3D) { o.traverse((x) => { const m = x as THREE.Mesh; m.geometry?.dispose?.(); const mats = Array.isArray(m.material) ? m.material : m.material ? [m.material] : []; mats.forEach((k) => { for (const v of Object.values(k)) if (v instanceof THREE.Texture) v.dispose(); k.dispose(); }); }); }
