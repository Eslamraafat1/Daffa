import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { FILMS, start } from "../../src/three/films";
import images from "../../src/content/images.json";
import { SERVICE_DETAILS } from "../../src/content/services";
import { COUNTRY_CONTENT } from "../../src/content/countries";
describe("live worlds", () => {
  it("every service and country page has a film", () => { for (const s of SERVICE_DETAILS) expect(FILMS[s.image]?.shots.length, s.slug).toBeGreaterThan(1); for (const c of COUNTRY_CONTENT) expect(FILMS[c.image]?.shots.length, c.slug).toBeGreaterThan(1); });
  for (const name of Object.keys(images).filter((n) => !n.startsWith("hero"))) it(`${name} plays from start to end without breaking`, () => {
    for (const film of [false, true]) { const w = start(name, film, 1.6, 256); for (let i = 0; i <= 60; i++) { const p = i / 60; w.frame({ p, b: p * 4, t: i / 20, dt: 0.05, px: Math.sin(i), py: Math.cos(i), spin: p }); }
      w.scene.traverse((o) => { for (const v of [o.position, o.scale] as THREE.Vector3[]) expect([v.x, v.y, v.z].every(Number.isFinite), `${name} ${o.name}`).toBe(true); }); expect(w.cam.position.toArray().every(Number.isFinite)).toBe(true); expect(w.cam.position.y).toBeGreaterThan(0.3); }
  });
  for (const name of Object.keys(FILMS)) it(`${name}: vehicles never drive through each other`, () => {
    const w = start(name, true, 1.6, 256), seen = new Map<string, string>(), c = new THREE.Vector3(), z = new THREE.Vector3();
    for (let i = 0; i <= 160; i++) { const p = i / 160; w.frame({ p, b: p * 4, t: i / 16, dt: 1 / 16, px: 0, py: 0, spin: 0 }); w.scene.updateMatrixWorld(true);
      const v = w.scene.children.filter((o) => o.visible && (o as THREE.Mesh).geometry?.userData.kind === "vehicle").map((o) => { const g = (o as THREE.Mesh).geometry; if (!g.boundingBox) g.computeBoundingBox(); g.boundingBox!.getCenter(c); g.boundingBox!.getSize(z); return { c: o.localToWorld(c.clone()), r: Math.min(z.x, z.z) * o.scale.x * 0.5 }; });
      v.forEach((a, x) => v.slice(x + 1).forEach((b, y) => { const k = `${x}-${x + 1 + y}`; if (a.c.distanceTo(b.c) < (a.r + b.r) * 0.95) seen.set(k, `${seen.get(k)?.split("..")[0] ?? p.toFixed(2)}..${p.toFixed(2)}`); })); }
    expect([...seen].join(" ")).toBe("");
  });
});
