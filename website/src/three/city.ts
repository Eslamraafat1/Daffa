import * as THREE from "three";
import { cardMaterial, disposeAll, INK, make, rand, type Theme } from "./kit";

export const CITY = { half: 13, block: 3.25 };
/** The hero city: hundreds of instanced vehicles that drift aimlessly until `order` goes from 0 to 1. */
export class City {
  readonly group = new THREE.Group();
  order = 0; pointer = new THREE.Vector3(999, 0, 999);
  private fleets: { mesh: THREE.InstancedMesh; items: { seed: number; lane: number; axis: 0 | 1; dir: 1 | -1; speed: number; phase: number; wx: number; wz: number; wa: number }[] }[] = [];
  private routes: THREE.InstancedMesh; private dummy = new THREE.Object3D(); private routeMat: THREE.MeshBasicMaterial; readonly parcel: THREE.Mesh; private lead: THREE.Mesh;
  constructor(theme: Theme, count = 260) {
    const r = rand(7), { half, block } = CITY, dark = theme === "dark", n = Math.floor((half * 2) / block), mat = cardMaterial(), g = this.group;
    const ground = new THREE.Mesh(new THREE.BoxGeometry(half * 2 + 3, 0.5, half * 2 + 3).translate(0, -0.25, 0), new THREE.MeshStandardMaterial({ color: dark ? "#141A40" : INK.road, roughness: 1 })); ground.receiveShadow = true; g.add(ground);
    const walls = dark ? ["#3A447F", "#2F3870", "#49549A"] : [INK.card, "#EEF1FA", INK.sand], kinds: Record<string, { geo: THREE.BufferGeometry; at: THREE.Matrix4[] }> = {};
    const kind = (k: string, f: () => THREE.BufferGeometry) => (kinds[k] ??= { geo: f(), at: [] }), put = (k: { at: THREE.Matrix4[] }, x: number, z: number, ry = 0, s = 1) => { this.dummy.position.set(x, 0.1, z); this.dummy.rotation.set(0, ry, 0); this.dummy.scale.setScalar(s); this.dummy.updateMatrix(); k.at.push(this.dummy.matrix.clone()); };
    const pads: THREE.Matrix4[] = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const x = -half + block * (i + 0.5), z = -half + block * (j + 0.5), c = Math.hypot(x, z) / half; pads.push(new THREE.Matrix4().makeTranslation(x, 0.05, z)); const v = r();
      if (v < 0.07) { put(kind("mosque", () => make.mosque(walls[0], INK.carbon)), x, z, r() > 0.5 ? 0 : Math.PI / 2, 1.05); continue; }
      if (v < 0.16) { for (let k = 0; k < 4; k++) put(kind("palm", make.palm), x + (r() - 0.5) * 1.6, z + (r() - 0.5) * 1.6, r() * 6, 0.8 + r() * 0.5); continue; }
      if (v < 0.24) { put(kind("wind", () => make.windTower(dark ? walls[2] : INK.sand)), x - 0.35, z, 0, 1.15); put(kind("palm", make.palm), x + 0.85, z + 0.6, r() * 6); continue; }
      if (v < 0.32 && c < 0.75) { const h = 3 + Math.floor(r() * 3); put(kind(`tower${h}`, () => make.tower(h, dark ? "#4354F0" : INK.glass)), x, z, 0, 1.3); continue; }
      for (const [ox, oz] of [[-0.58, -0.58], [0.58, -0.58], [-0.58, 0.58], [0.58, 0.58]] as const) { const t = Math.floor(r() * 5), h = [0.9, 1.3, 1.7, 2.2, 2.8][t]! * (1.15 - c * 0.45), key = Math.round(h * 4) / 4; put(kind(`b${key}-${t % 3}`, () => make.block(0.95, Math.max(0.6, key), 0.95, walls[t % 3], [INK.carbon, INK.pink, INK.yellow][t % 3])), x + ox, z + oz, r() > 0.5 ? 0 : Math.PI); }
    }
    const pad = new THREE.InstancedMesh(new THREE.BoxGeometry(block - 0.95, 0.1, block - 0.95), new THREE.MeshStandardMaterial({ color: dark ? "#27306A" : "#F6F7FC", roughness: 1 }), pads.length); pads.forEach((m, i) => pad.setMatrixAt(i, m)); pad.receiveShadow = true; g.add(pad);
    for (const k of Object.values(kinds)) { const m = new THREE.InstancedMesh(k.geo, mat, k.at.length); k.at.forEach((x, i) => m.setMatrixAt(i, x)); m.castShadow = m.receiveShadow = true; g.add(m); }
    // Roads run between blocks. Two directions, two sides each.
    this.routeMat = new THREE.MeshBasicMaterial({ color: dark ? "#8E9BFF" : INK.carbon, transparent: true, opacity: 0 }); this.routes = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.012, 0.07), this.routeMat, (n + 1) * 2 * 60); this.routes.frustumCulled = false; g.add(this.routes);
    const spec: [THREE.BufferGeometry, number][] = [[make.van(), 0.34], [make.car(), 0.4], [make.bike(), 0.26]];
    for (const [geo, share] of spec) { const c = Math.round(count * share), mesh = new THREE.InstancedMesh(geo, mat, c); mesh.castShadow = true; mesh.frustumCulled = false; g.add(mesh); this.fleets.push({ mesh, items: Array.from({ length: c }, () => ({ seed: r() * 100, lane: Math.floor(r() * (n + 1)), axis: r() > 0.5 ? 1 : 0, dir: r() > 0.5 ? 1 : -1, speed: 1.1 + r() * 0.9, phase: r() * half * 2, wx: (r() - 0.5) * half * 2, wz: (r() - 0.5) * half * 2, wa: r() * Math.PI * 2 })) }); }
    this.lead = new THREE.Mesh(make.van(INK.card, INK.carbon), mat); this.parcel = new THREE.Mesh(make.parcel(0.62), mat); this.lead.castShadow = this.parcel.castShadow = true; g.add(this.lead, this.parcel); this.layRoutes();
  }
  private bend(x: number, z: number): number { const d = Math.hypot(x - this.pointer.x, z - this.pointer.z); return d < 3.2 ? (1 - d / 3.2) ** 2 * 0.85 : 0; }
  private layRoutes() {
    const { half, block } = CITY, n = Math.floor((half * 2) / block); let i = 0; const seg = (half * 2) / 60;
    for (const axis of [0, 1] as const) for (let lane = 0; lane <= n; lane++) for (let k = 0; k < 60; k++) { const a = -half + (k + 0.5) * seg, b = -half + lane * block, x = axis ? b : a, z = axis ? a : b, y = this.bend(x, z); this.dummy.position.set(x, 0.03 + y, z); const y2 = this.bend(axis ? x : x + seg, axis ? z + seg : z); this.dummy.rotation.set(axis ? -Math.atan2(y2 - y, seg) : 0, axis ? Math.PI / 2 : 0, axis ? 0 : Math.atan2(y2 - y, seg)); if (axis) this.dummy.rotation.set(0, -Math.PI / 2, 0); this.dummy.scale.set(seg * 0.72, 1, 1); this.dummy.updateMatrix(); this.routes.setMatrixAt(i++, this.dummy.matrix); }
    this.routes.count = i; this.routes.instanceMatrix.needsUpdate = true;
  }
  /** `t` seconds, `dt` seconds. */
  update(t: number, dt: number) {
    const { half, block } = CITY, o = THREE.MathUtils.smootherstep(this.order, 0, 1), W = half * 2, d = this.dummy;
    this.routeMat.opacity = o * 0.95; if (o > 0.02 && this.laid.distanceToSquared(this.pointer) > 1e-4) { this.laid.copy(this.pointer); this.layRoutes(); }
    for (const f of this.fleets) { f.items.forEach((v, i) => {
      v.wa += Math.sin(t * 0.9 + v.seed) * dt * 1.7; v.wx += Math.cos(v.wa) * v.speed * dt; v.wz -= Math.sin(v.wa) * v.speed * dt; if (Math.abs(v.wx) > half || Math.abs(v.wz) > half) { v.wa += Math.PI * 0.7; v.wx = THREE.MathUtils.clamp(v.wx, -half, half); v.wz = THREE.MathUtils.clamp(v.wz, -half, half); }
      const a = ((((v.phase + t * v.speed * v.dir) % W) + W) % W) - half, b = -half + v.lane * block + 0.24 * v.dir * (v.axis ? -1 : 1), ox = v.axis ? b : a, oz = v.axis ? a : b, oa = v.axis ? (v.dir > 0 ? -Math.PI / 2 : Math.PI / 2) : v.dir > 0 ? 0 : Math.PI;
      const x = v.wx + (ox - v.wx) * o, z = v.wz + (oz - v.wz) * o; let da = (oa - v.wa) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
      d.position.set(x, 0.04 + this.bend(x, z) + (1 - o) * 0.02, z); d.rotation.set(0, v.wa + da * o, 0); d.scale.setScalar(0.42); d.updateMatrix(); f.mesh.setMatrixAt(i, d.matrix); }); f.mesh.instanceMatrix.needsUpdate = true; }
    // The one vehicle the camera follows, with our parcel on its roof rack.
    this.way = t * 1.25; const p = this.along(0); this.lead.position.set(p.x, 0.04, p.z); this.lead.rotation.y = this.parcel.rotation.y = -p.h; this.lead.scale.setScalar(0.56); this.parcel.position.set(p.x - Math.cos(p.h) * 0.1, 0.6, p.z - Math.sin(p.h) * 0.1); this.parcel.scale.setScalar(0.62);
  }
  private way = 0; private laid = new THREE.Vector3(Infinity, 0, 0);
  /** A point on the lead van's circuit, `d` ahead of the van: four roads and four wide left turns on the outer lane, so it never jumps and the camera behind it never leaves the road. */
  along(d: number) {
    const a = CITY.block * 2 + 0.24, r = 0.9, L = 2 * (a - r), leg = L + (Math.PI * r) / 2, P = leg * 4, s = (((this.way + d) % P) + P) % P, k = Math.floor(s / leg), u = s - k * leg, f = Math.max(0, u - L) / r;
    let x = -a + r + Math.min(u, L) + r * Math.sin(f), z = -a + r - r * Math.cos(f); for (let i = 0; i < k; i++) [x, z] = [-z, x];
    return { x, z: -z, h: -f - (k * Math.PI) / 2 };
  }
  dispose() { disposeAll(this.group); }
}
export function lightRig(scene: THREE.Scene, theme: Theme, size = 16, shadow = 2048) {
  const dark = theme === "dark", sun = new THREE.DirectionalLight(dark ? "#AEB8FF" : "#FFE2B8", dark ? 3.4 : 3.1); sun.position.set(-12, 11, 7); sun.castShadow = true; sun.shadow.mapSize.set(shadow, shadow); Object.assign(sun.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  scene.add(sun, new THREE.HemisphereLight(dark ? "#8390FF" : "#DCE4FF", dark ? "#2A3268" : "#E6D9C4", dark ? 2.6 : 1.35)); return sun;
}
