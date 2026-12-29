import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { INK as C, make } from "./kit";
import type { Build, Ctx } from "./scenes";

/** Worlds built for the scroll films. Moving parts carry a name, so src/three/films.ts can find them. The still picture of each is its poster. */
export const tint = (m: THREE.Mesh, color: string, name = "", rough = 0.88) => { m.material = new THREE.MeshStandardMaterial({ color, roughness: rough }); m.name = name; return m; };
const slab = (w: number, h: number, d: number, r = 0.07) => new RoundedBoxGeometry(w, h, d, 4, Math.min(r, h / 2.1));
const named = (m: THREE.Mesh, name: string) => { m.name = name; return m; };
/** Several solid pieces that move as one thing. */
function prop(c: Ctx, name: string, at: [number, number, number], parts: [THREE.BufferGeometry, string, [number, number, number]?][]) {
  const g = new THREE.Group(); g.name = name; g.position.set(...at);
  for (const [geo, color, pos] of parts) { const m = tint(new THREE.Mesh(geo), color); m.position.set(...(pos ?? [0, 0, 0])); m.castShadow = m.receiveShadow = true; g.add(m); }
  c.scene.add(g); return g;
}
export const pin = (c: Ctx, name: string, x: number, y: number, z: number, s = 1, color: string = C.carbon) => { const g = prop(c, name, [x, y, z], [[new THREE.SphereGeometry(0.5, 30, 22), color, [0, 1.35, 0]], [new THREE.ConeGeometry(0.42, 1.2, 30).rotateX(Math.PI), color, [0, 0.6, 0]], [new THREE.SphereGeometry(0.2, 20, 14), C.card, [0, 1.42, 0.36]]]); g.scale.setScalar(s); return g; };
const phone = (c: Ctx, name: string, at: [number, number, number]) => prop(c, name, at, [[slab(2.1, 3.7, 0.26, 0.26), C.night], [slab(1.86, 3.4, 0.1, 0.16), C.pink, [0, 0, 0.12]], [slab(1.4, 0.5, 0.12), C.card, [0, 0.95, 0.18]], [slab(1.4, 0.5, 0.12), C.card, [0, 0.25, 0.18]], [slab(1.4, 0.55, 0.14, 0.2), C.carbon, [0, -1.05, 0.2]]]);
const papers = (c: Ctx, name: string, at: [number, number, number]) => prop(c, name, at, [[slab(3.3, 2.1, 0.12, 0.14), C.card], [slab(0.95, 1.15, 0.12), C.glass, [-0.95, 0.12, 0.08]], [new THREE.SphereGeometry(0.27, 22, 16), "#B98A63", [-0.95, 0.3, 0.2]], [slab(1.45, 0.17, 0.1), C.carbon, [0.6, 0.5, 0.08]], [slab(1.45, 0.13, 0.1), C.road, [0.6, 0.12, 0.08]], [slab(1.05, 0.13, 0.1), C.road, [0.4, -0.2, 0.08]], [slab(2.8, 0.16, 0.1), C.yellow, [0, -0.78, 0.08]]]);
/** A rubber stamp above the sheet it will approve. */
const stamp = (c: Ctx, name: string, at: [number, number, number]) => prop(c, name, at, [[new THREE.CylinderGeometry(0.95, 0.95, 0.34, 44), C.carbon], [new THREE.CylinderGeometry(0.2, 0.34, 1.1, 28), C.night, [0, 0.7, 0]], [new THREE.SphereGeometry(0.42, 26, 18), C.night, [0, 1.42, 0]]]);
const toggle = (c: Ctx, name: string, at: [number, number, number], s = 1) => { const g = prop(c, name, at, [[new THREE.CapsuleGeometry(0.72, 1.7, 10, 32).rotateZ(Math.PI / 2).scale(1, 1, 0.32), C.night], [new THREE.CylinderGeometry(0.56, 0.56, 0.4, 40).rotateX(Math.PI / 2), C.card, [-0.85, 0, 0.16]]]); g.scale.setScalar(s); g.children[0]!.name = `${name}-track`; g.children[1]!.name = `${name}-knob`; return g; };

/** Example amounts (base, distance, weight, zone, cash handling, tax) until the page passes the engine's own. */
export const TOWER = [60, 42, 15, 12, 10, 19], TOWER_TONE = [C.carbon, C.yellow, C.pink, C.kraft, C.card, C.night];
export const towerHeights = (v: number[]) => { const sum = v.reduce((a, b) => a + b, 0) || 1; return v.map((x) => 0.24 + (x / sum) * 3.1); };
export const PLOT = 9.5;

export const SETS: Record<string, Build> = {
  "price-tower": (c) => {
    c.ground("#DDE2F5"); for (let i = 0; i < 9; i++) { const x = -7.2 + i * 1.8; if (Math.abs(x) > 1) c.add(make.block(1.2, 1 + c.r() * 1.9, 1.1, [C.card, "#EEF1FA", C.sand][i % 3], [C.pink, C.carbon, C.yellow][i % 3]), x, -2.8 - (i % 2) * 0.7); }
    c.road([[-14, 2.8], [14, 2.8]], 2, true); tint(c.add(slab(3.1, 0.14, 3.1), 0, 0, 0, 1, 0.07), "#B9C1E4"); let y = 0.14;
    towerHeights(TOWER).forEach((h, i) => { tint(c.add(slab(2.4, 1, 2.4, 0.06), 0, 0, 0, 1, y + h / 2), TOWER_TONE[i]!, `slab${i}`).scale.y = h - 0.03; y += h; });
    named(c.add(make.parcel(0.95), 0, 0, 0.35, 1, y), "crown"); named(c.add(make.car(C.yellow), -3.6, 2.28, 0, 1.25), "car"); named(c.add(make.van(), 4.4, 3.36, Math.PI, 1.2), "van"); c.add(make.palm(), 2.5, 1.2, 0, 1.2); c.add(make.palm(), -2.6, 1.1, 1, 1);
    c.look([6.4, 5.2, 10.6], [0, 2.05, 0], 33);
  },
  "first-order": (c) => {
    c.ground("#F9D3DF"); c.road([[-14, 3.3], [14, 3.3]], 1.5, true);
    named(c.add(make.shop(C.carbon, "#EEF1FA"), -4.7, -1.4, 0.12, 2.1), "left"); named(c.add(make.shop(C.yellow), 4.7, -1.4, -0.12, 2.1), "right"); named(c.add(make.shop(C.pink), 0, -1, 0, 2.7), "shop"); pin(c, "pin", 1.15, 0.1, 1.25, 0.85);
    named(c.add(make.parcel(1.05), -0.7, 1.55, 0.25), "parcel"); prop(c, "label", [-0.7, 0.78, 1.55], [[slab(0.52, 0.035, 0.68, 0.015), C.card], [slab(0.4, 0.03, 0.06, 0.01), C.night, [0, 0.02, 0.2]], [slab(0.4, 0.03, 0.03, 0.01), C.night, [0, 0.02, 0.1]], [slab(0.4, 0.03, 0.09, 0.01), C.carbon, [0, 0.02, -0.18]]]).rotation.y = 0.25;
    named(c.add(make.van(), 2.9, 3.1, Math.PI, 1.65), "van"); c.add(make.palm(), -2.6, 0.7, 0, 1.4); c.add(make.palm(), 7.3, 0.4, 2, 1.5); c.look([2, 4.6, 11.2], [0.2, 1.15, 0], 33);
  },
  "first-shift": (c) => {
    c.ground("#FFE68C", 150); c.road([[-26, 0], [58, 0]], 2, true); const tones = [C.card, C.sand, "#EEF1FA"];
    for (let i = 0; i < 34; i++) { const x = -22 + i * 2.2; c.add(make.block(1.3 + c.r() * 0.3, 1.1 + c.r() * 2.6, 1.2, tones[i % 3], [C.carbon, C.pink, C.yellow][i % 3]), x, -5.4 - (i % 2)); if (i % 3 === 1) c.add(make.palm(), x + 1, -3.3, i, 1.2); }
    phone(c, "phone", [1, 2.15, -2.3]); papers(c, "papers", [PLOT + 1, 1.7, -2.4]); tint(c.add(slab(3.4, 0.12, 2.3), 2 * PLOT + 1, -2.5, 0, 1, 0.1), C.card, "sheet"); tint(c.add(new THREE.CylinderGeometry(0.95, 0.95, 0.04, 44), 2 * PLOT + 1, -2.5, 0, 1, 0.18), C.carbon, "mark"); stamp(c, "stamp", [2 * PLOT + 1, 1.9, -2.5]); toggle(c, "toggle", [3 * PLOT + 1, 1.7, -2.3], 1.35);
    named(c.add(make.car(C.yellow), -1.6, 0.35, 0, 1.7), "car"); c.look([1.4, 3.7, 11], [0.4, 1.35, -0.6], 33);
  },
  meet: (c) => {
    c.ground("#FFE68C", 60); const half = tint(c.add(new THREE.PlaneGeometry(30, 60).rotateX(-Math.PI / 2), -15, 0, 0, 1, 0.004), "#F9D3DF"); half.castShadow = false; c.road([[0.9, 1.5], [18, 1.5]], 1.6, true);
    c.add(make.shop(C.pink), -4.4, -1.1, 0.16, 2.3); for (let i = 0; i < 5; i++) c.add(make.block(1.2, 1.3 + c.r() * 2, 1.1, [C.card, C.sand][i % 2], [C.carbon, C.yellow][i % 2]), 3.1 + i * 1.9, -3.2 - (i % 2) * 0.6); c.add(make.palm(), -6.9, 0.7, 0, 1.3); c.add(make.palm(), 6.6, -0.7, 1, 1.3);
    prop(c, "frame", [0, 0, 0.9], [[slab(0.22, 3.3, 0.34, 0.04), C.night, [-0.98, 1.65, 0]], [slab(0.22, 3.3, 0.34, 0.04), C.night, [0.98, 1.65, 0]], [slab(2.18, 0.24, 0.34, 0.04), C.night, [0, 3.3, 0]]]); const door = prop(c, "door", [-0.86, 0, 0.9], [[slab(1.72, 3.16, 0.14, 0.03), C.carbon, [0.86, 1.6, 0]], [new THREE.SphereGeometry(0.1, 16, 12), C.yellow, [1.5, 1.5, 0.14]]]); door.rotation.y = 0;
    named(c.add(make.parcel(0.95), -2.1, 1.5, 0.2), "parcel"); named(c.add(make.car(C.yellow), 4.6, 1.5, Math.PI, 1.55), "car");
    prop(c, "a0", [-4, 3.9, 0.7], [[slab(1.3, 1.7, 0.1, 0.05), C.card], [slab(0.9, 0.14, 0.06), C.carbon, [0, 0.5, 0.07]], [slab(0.9, 0.09, 0.06), C.road, [0, 0.18, 0.07]], [slab(0.9, 0.09, 0.06), C.road, [0, -0.08, 0.07]], [slab(0.6, 0.09, 0.06), C.road, [-0.15, -0.34, 0.07]]]);
    prop(c, "a1", [-4, 3.9, 0.7], [[slab(1.9, 1.05, 0.14, 0.12), C.carbon], [new THREE.CylinderGeometry(0.34, 0.34, 0.12, 36).rotateX(Math.PI / 2), C.yellow, [-0.42, 0, 0.1]], [slab(0.7, 0.14, 0.08), C.card, [0.42, 0.16, 0.08]], [slab(0.5, 0.1, 0.08), C.card, [0.32, -0.14, 0.08]]]);
    prop(c, "a2", [-4, 3.9, 0.7], [[slab(1.35, 1.75, 0.06, 0.02), C.card], ...[0, 1, 2, 3, 4, 5, 6].map((i): [THREE.BufferGeometry, string, [number, number, number]] => [slab(i % 3 ? 0.06 : 0.12, 0.5, 0.05, 0.01), C.night, [-0.42 + i * 0.14, -0.48, 0.04]]), [slab(0.9, 0.16, 0.05), C.carbon, [0, 0.55, 0.04]], [slab(0.9, 0.08, 0.05), C.road, [0, 0.24, 0.04]]]);
    pin(c, "a3", -4, 3.1, 0.7, 0.9, C.carbon);
    toggle(c, "b0", [4.2, 3.9, 0.7], 0.8); prop(c, "b1", [4.2, 3.9, 0.7], [[new THREE.TorusGeometry(0.8, 0.13, 18, 60), C.carbon], [new THREE.CylinderGeometry(0.52, 0.52, 0.14, 40).rotateX(Math.PI / 2), C.card]]);
    prop(c, "b2", [4.2, 3.9, 0.7], [[new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(-0.9, -0.5, 0), new THREE.Vector3(-0.3, 0.45, 0), new THREE.Vector3(0.3, -0.35, 0), new THREE.Vector3(0.9, 0.5, 0)]), 60, 0.09, 12), C.carbon], [new THREE.SphereGeometry(0.24, 24, 16), C.pink, [-0.9, -0.5, 0]], [new THREE.SphereGeometry(0.24, 24, 16), C.card, [0.9, 0.5, 0]]]); pin(c, "b3", 4.2, 3.1, 0.7, 0.9, C.pink);
    for (const n of ["a1", "a2", "a3", "b1", "b2", "b3"]) c.scene.getObjectByName(n)!.visible = false; c.look([0, 5.4, 16.4], [0, 1.2, 0], 40);
  },
};
