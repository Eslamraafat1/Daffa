import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { Harbour } from "../../src/three/harbour";
import { MAX_FLEET, perBox, phaseAt, PILE, STOPS, type HarbourState, type Wheels } from "../../src/three/harbour-data";
const run = (kind: keyof typeof STOPS, s: HarbourState, aspect = 2.8, secs = 8) => { const h = new Harbour(kind, true, "day", 256); for (let i = 0; i < secs * 20; i++) h.frame(s, i / 20, 0.05, 0, 0, aspect); return h; };
const standing = (h: Harbour) => { const m = h.scene.children.find((o) => (o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).count === h.n * PILE) as THREE.InstancedMesh, a = new THREE.Matrix4(), v = new THREE.Vector3(), out = Array<number>(h.n).fill(0); for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, a); if (v.setFromMatrixScale(a).x > 0.5) out[Math.floor(i / PILE)]!++; } return out; };
const state = (stock: number[], fleet: Wheels[] = [], focus = -1): HarbourState => ({ stock, stuck: stock.map((n) => Math.min(1, n)), fleet, focus, beats: stock.map(() => 0) });
describe("the harbour shows the real numbers", () => {
  it("stands one box for each parcel, and takes them away again", () => { const s = state([6, 8, 14, 3, 0, 6, 11]), h = run("ops", s); expect(standing(h)).toEqual(s.stock); s.stock = [0, 8, 2, 3, 1, 6, 11]; for (let i = 0; i < 200; i++) h.frame(s, 8 + i / 20, 0.05, 0, 0, 2.8); expect(standing(h)).toEqual(s.stock); });
  it("lets one box stand for several when there are many", () => { const s = state([90, 5, 0, 0, 0, 0, 40]); expect(perBox(s.stock)).toBe(5); expect(standing(run("ops", s))).toEqual([18, 1, 0, 0, 0, 0, 8]); });
  it("puts a vehicle on the road for each driver, none for nobody, and they never touch", () => {
    const cars = (h: Harbour) => h.scene.children.filter((o) => o.position.z > 0 && o.position.z < 2 && (o as THREE.Mesh).geometry?.userData.kind === "vehicle"); expect(cars(run("ops", state([1, 0, 0, 0, 0, 0, 0])))).toHaveLength(0);
    const s = state([1, 1, 1, 1, 1, 1], Array.from({ length: 20 }, (_, i) => (["van", "car", "bike"] as const)[i % 3]!)), h = run("merchant", s); expect(cars(h)).toHaveLength(MAX_FLEET);
    for (let i = 0; i < 600; i++) { h.frame(s, i / 10, 0.1, 0, 0, 2.8); const c = cars(h); c.forEach((a, x) => c.slice(x + 1).forEach((b) => { if (Math.abs(a.position.z - b.position.z) < 0.3) expect(Math.abs(a.position.x - b.position.x)).toBeGreaterThan(2.1); })); }
  });
  it("keeps every stop's name in view on a wide screen, and the chosen one on any screen", () => { const h = run("ops", state([1, 1, 1, 1, 1, 1, 1])); expect(h.tags.every((g) => g.on && g.y > 0.5 && g.y < 0.9)).toBe(true); for (const a of [0.9, 2.8]) for (let k = 0; k < 7; k++) { const g = run("ops", state([1, 1, 1, 1, 1, 1, 1], [], k), a).tags[k]!; expect(g.x).toBeGreaterThan(0.1); expect(g.x).toBeLessThan(0.9); expect(g.y).toBeLessThan(0.9); } });
  it("knows the time of day", () => { expect([0, 6, 12, 17, 23].map(phaseAt)).toEqual(["night", "dawn", "day", "dusk", "night"]); });
});
