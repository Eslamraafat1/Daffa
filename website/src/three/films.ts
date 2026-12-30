import * as THREE from "three";
import { compose, type Ctx } from "./scenes";
import { PLOT, SCREENS, TOWER, towerHeights } from "./sets";
import { signal } from "./signal";
import { INK as C } from "./kit";

/** What happens in each world as the page scrolls. `p` is the scroll (0 to 1), `b` the step it is on (0 to n), `t` seconds, `px`/`py` the pointer (-1 to 1), `spin` how far the visitor dragged. */
export type Frame = { p: number; b: number; t: number; dt: number; px: number; py: number; spin: number };
type V = [number, number, number];
export type Shot = [from: V, at: V, fov?: number];
type Kit = { scene: THREE.Scene; c: Ctx; sun: THREE.DirectionalLight; get: (n: string) => THREE.Object3D; narrow: boolean; near: (x: number, z: number, y?: number) => THREE.Object3D; sky: (c: THREE.ColorRepresentation) => void; data?: number[] };
type Film = { shots: Shot[]; /** The page around the words takes the colour of the sky. */ paper?: boolean; run?: (k: Kit) => (f: Frame) => void; chase?: (f: Frame) => V };

const { clamp, lerp, smoothstep: seg } = THREE.MathUtils, on = (x: number) => clamp(x, 0, 1), back = (x: number) => { const u = on(x) - 1; return 1 + 2.4 * u * u * u + 1.4 * u * u; };
const curve = (pts: [number, number][], tension = 0.35) => new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, "catmullrom", tension);
const at = new THREE.Vector3(), dir = new THREE.Vector3();
/** Puts something on a road at `u` and turns it to face the way it is going. */
const ride = (o: THREE.Object3D, c: THREE.CatmullRomCurve3, u: number, t = 0, y = o.userData.y ??= o.position.y) => { c.getPointAt(on(u), at); c.getTangentAt(on(u), dir); o.position.set(at.x, y + Math.sin(t * 11) * 0.008, at.z); o.rotation.y = -Math.atan2(dir.z, dir.x); };
const hop = (o: THREE.Object3D, a: THREE.Vector3 | V, b: THREE.Vector3 | V, u: number, h = 1.4) => { const [ax, ay, az] = Array.isArray(a) ? a : a.toArray(), [bx, by, bz] = Array.isArray(b) ? b : b.toArray(), k = on(u); o.position.set(lerp(ax, bx, k), lerp(ay, by, k) + Math.sin(k * Math.PI) * h, lerp(az, bz, k)); };
const grow = (o: THREE.Object3D, u: number) => { const s = (o.userData.s ??= o.scale.x) as number, k = back(u); o.visible = u > 0.002; o.scale.setScalar(Math.max(0.001, s * k)); };
const col = (a: string, b: string) => { const x = new THREE.Color(a), y = new THREE.Color(b), o = new THREE.Color(); return (k: number) => o.copy(x).lerp(y, on(k)); };

const COUNTRY_SHOTS: Shot[] = [[[6.2, 5.4, 9.6], [0, 0.9, -0.7], 33], [[-4.6, 2.4, 7.4], [0.4, 1.5, -2.4], 35], [[3.4, 2.1, 5.8], [1, 0.8, -0.6], 34]];
const country: Film = { shots: COUNTRY_SHOTS, run: (k) => {
  const van = k.near(-1.6, 1.05), car = k.near(2.7, 1.8), boats = k.scene.children.filter((o) => (o as THREE.Mesh).geometry?.userData.kind === "boat"), there = curve([[-11, 1.05], [3.1, 1.05]]), other = curve([[13, 1.85], [-14, 1.85]]);
  return ({ p, t }) => { ride(van, there, 0.62 + p * 0.38, t); ride(car, other, (0.38 + p * 0.5 + t * 0.012) % 1, t); boats.forEach((o) => { o.rotation.z = Math.sin(t * 1.3) * 0.05; }); };
} };

/** The phone's glass: one real screen slides over the last. Drawn flat, so the text stays sharp. */
function glass(lang: string, flip: boolean) {
  const load = new THREE.TextureLoader(), blank = new THREE.Texture(), maps = SCREENS.map((s) => { const t = load.load(`/captures/app-${s}-${lang}.webp`, () => { t.userData.ready = true; }); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; });
  const m = new THREE.ShaderMaterial({ transparent: true, uniforms: { a: { value: blank }, b: { value: blank }, k: { value: 1 }, flip: { value: flip ? 1 : 0 } }, vertexShader: "varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: "varying vec2 v; uniform sampler2D a, b; uniform float k, flip; void main() { vec2 q = abs(v - .5) * vec2(1.9, 4.11) - vec2(.95, 2.055) + .2; if (length(max(q, 0.)) > .2) discard; vec2 u = vec2(mix(v.x, 1. - v.x, flip), v.y); float e = 1. - k * 1.06; vec4 c = u.y > e + .06 * (1. - k) || k >= 1. ? texture2D(b, u) : texture2D(a, vec2(u.x, min(1., u.y + k * .12))); if (k > 0. && k < 1. && abs(u.y - e) < .008) c = vec4(.02, .037, .69, 1.); gl_FragColor = vec4(c.rgb, 1.); #include <colorspace_fragment>\n }".replace("#include", "\n#include") });
  return { m, maps };
}

export const FILMS: Record<string, Film> = {
  /* Three screens for the shop, three for the driver, and what each one sets in motion around the phone. */
  "app-film": {
    shots: [[[2.8, 3.6, 9.6], [0, 2.3, 0], 34], [[-2.2, 3.1, 9], [0.3, 2.5, 0], 34], [[3.6, 3.4, 9.8], [0.4, 2.4, 0], 34], [[-3.4, 2.6, 9.6], [0.2, 2.1, 0.4], 35], [[2.4, 6.2, 9.4], [0, 1.9, 0.2], 35], [[-1.6, 2.9, 9.9], [0, 2.45, 0], 34]], paper: true,
    run: ({ get, sky, data, sun, scene }) => {
      const g = get("phone"), ui = get("ui"), pane = get("glass") as THREE.Mesh, slip = get("slip"), parcel = get("parcel"), car = get("car"), st = get("stamp"), pins = [get("pinA"), get("pinB")], coins = Array.from({ length: 12 }, (_, i) => get(`coin${i}`)), cy = coins.map((o) => o.position.y), bars = [0, 1, 2, 3].map((i) => get(`bar${i}`) as THREE.Mesh), way = curve([[14, 2.7], [-14, 2.7]]), ground = scene.children.find((o) => (o as THREE.Mesh).geometry?.type === "PlaneGeometry") as THREE.Mesh, land = ground.material as THREE.MeshStandardMaterial, s0 = sun.intensity;
      const real = typeof document === "undefined" ? null : glass(data?.[0] ? "en" : "ar", !!data?.[1]), screen = real && new THREE.Mesh(new THREE.PlaneGeometry(1.9, 4.11), real.m); if (screen) { screen.position.z = 0.165; screen.visible = false; g.add(screen); }
      const day = col("#FBE3EA", "#FFF0BC"), floor = col("#F9D3DF", "#FFE68C"), dusk = new THREE.Color("#1A2047"), tone = new THREE.Color(), lit = new THREE.Color(C.yellow), off = new THREE.Color("#5A639B"), mark = pane.position.z;
      return ({ b, t, spin }) => {
        const i = clamp(Math.floor(b + 0.12), 0, 5), k = i ? seg(b + 0.12 - i, 0, 0.26) : 1, drv = seg(b, 2.75, 3.15), night = seg(b, 4.7, 5.1), show = (n: number) => seg(b, n - 0.18, n + 0.12) * (1 - seg(b, n + 0.82, n + 1.02));
        if (real && screen && real.maps[i]!.userData.ready && real.maps[Math.max(0, i - 1)]!.userData.ready) { screen.visible = true; ui.visible = false; pane.position.z = mark - 0.02; real.m.uniforms.a!.value = real.maps[Math.max(0, i - 1)]!; real.m.uniforms.b!.value = real.maps[i]!; real.m.uniforms.k!.value = k; }
        tone.copy(day(drv)).lerp(dusk, night); sky(tone); land.color.copy(floor(drv)).lerp(dusk, night); sun.intensity = s0 * (1 - night * 0.62);
        g.rotation.y = Math.sin(b * 1.35 - 0.4) * 0.36 + spin; g.position.y = 2.45 + Math.sin(t * 0.9) * 0.05; g.rotation.z = Math.sin(t * 0.7) * 0.012;
        const map = Math.max(1 - seg(b, 0.8, 1), show(4)); pins.forEach((o, n) => { grow(o, on(map * 1.4 - n * 0.3)); o.position.y = Math.abs(Math.sin(t * 2.2 + n)) * 0.09; });
        const tear = seg(b, 1.25, 1.7), sl = seg(b, 0.85, 1.1) * (1 - seg(b, 1.85, 2.02)); slip.visible = sl > 0.01; slip.position.set(1.75 + tear * 0.3, 3.3 - tear * 1.6 + (1 - sl) * 2.4, 0.9 + tear * 0.6); slip.rotation.set(-tear * 0.5, -0.25, Math.sin(tear * Math.PI) * 0.35);
        parcel.visible = b < 2.9 || b > 4.85; hop(parcel, [-2, 0, 1.2], [-2, 0, 1.2], (t * 0.45) % 1, b > 0.9 && b < 2 ? 0.35 : 0.06);
        coins.forEach((o, n) => { const q = seg(b, 1.88 + n * 0.035, 2.08 + n * 0.035) * (1 - seg(b, 2.8, 2.98)); o.visible = q > 0.01; o.position.y = cy[n]! + (1 - q) * 5; o.rotation.x = (1 - q) * 6; });
        car.visible = b > 2.6; ride(car, way, seg(b, 2.6, 4.9) * 0.86, t); grow(st, show(5)); st.position.y = 1.15 + Math.abs(Math.cos(clamp((b - 5) * 5, 0, 3.4))) * 1.2;
        bars.forEach((o, n) => { grow(o, seg(b, 4.75 + n * 0.05, 4.95 + n * 0.05)); (o.material as THREE.MeshStandardMaterial).color.copy(n <= Math.floor((t * 0.8) % 5) - 1 ? lit : off); });
      };
    },
  },
  /* The question answers back: each key pressed sends a ripple through it. */
  ask: {
    shots: [],
    run: ({ scene, get }) => {
      const q = scene.children.filter((o) => /^q\d/.test(o.name)), home = q.map((o) => o.position.clone()), van = get("van"), car = get("car"); let seen = signal.ask, wave = 9;
      const round = (o: THREE.Object3D, a: number, r: number) => { o.position.set(Math.cos(a) * r, 0, Math.sin(a) * r); o.rotation.y = -a - Math.PI / 2; };
      return ({ t, dt }) => { if (signal.ask !== seen) { seen = signal.ask; if (wave > 0.35) wave = 0; } wave += dt; round(van, t * 0.42, 4.4); round(car, t * 0.42 + Math.PI, 4.4);
        q.forEach((o, i) => { const h = home[i]!, w = wave - h.y * 0.09 - Math.abs(h.x) * 0.05, j = w > 0 && w < 0.5 ? Math.sin((w / 0.5) * Math.PI) : 0, turn = (t * 0.16 + i * 0.37) % 6; o.position.set(h.x, h.y + Math.sin(t * 1.1 + h.y) * 0.015, h.z + j * 0.75); o.rotation.y = turn < 1 ? seg(turn, 0, 1) * Math.PI * 2 : 0; }); };
    },
  },
  /* Parcels stream along the wire. A real request from the page sends one ahead at full speed, and the answer flies home. */
  wire: {
    shots: [],
    run: ({ scene, get }) => {
      const way = new THREE.CatmullRomCurve3([[-4.6, 2.6, 0.4], [-2.4, 3.9, 0.9], [0.4, 2.5, 1.3], [2.6, 3.4, 0.9], [4.2, 2.6, 0.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, "catmullrom", 0.35), loads = [0, 1, 2].map((i) => get(`load${i}`)), reply = get("reply"), helm = get("helm"), lamps = scene.children.filter((o) => o.name.startsWith("lamp")) as THREE.Mesh[], P = new THREE.Vector3(); let seen = signal.wire, back = signal.reply, out = 9, home = 9, turn = 0;
      return ({ t, dt, spin }) => {
        if (signal.wire !== seen) { seen = signal.wire; out = 0; } if (signal.reply !== back) { back = signal.reply; home = -Math.max(0, 0.75 - out); } out += dt; home += dt;
        loads.forEach((o, i) => { const u = i === 0 && out < 0.8 ? seg(out, 0, 0.8) : (t * 0.07 + i / 3) % 1; way.getPointAt(on(u), P); o.position.set(P.x, P.y - 0.5, P.z); o.rotation.y = t * 0.6 + i; o.visible = i !== 0 || out < 0.8 || out > 2.6; });
        const busy = out > 0.6 && home < 0.3 ? 1 : 0; turn += dt * (0.35 + busy * 7); helm.rotation.z = turn + spin; lamps.forEach((m, i) => { m.scale.setScalar(1 + 0.55 * Math.max(0, Math.sin(t * (busy ? 16 : 2.4) + i * 1.9))); });
        const q = on(home / 1.1); reply.visible = home > 0 && home < 7; hop(reply, [4.2, 2.6, 0.9], [-1, 0.45, 3.1], q, 1.9); reply.rotation.set(0.2 + (1 - q) * 2.2, (1 - q) * 3, 0);
      };
    },
  },
  /* Round and round, and the parcel is right there. */
  lost: { shots: [], run: ({ near }) => { const car = near(2.7, 0.6), parcel = near(0, 0.6); return ({ t }) => { const a = t * 0.55, r = 2.7 + Math.sin(t * 0.23) * 0.25; car.position.set(Math.cos(a) * r, Math.abs(Math.sin(t * 9)) * 0.012, 0.6 + Math.sin(a) * r); car.rotation.y = -a - Math.PI / 2; parcel.position.y = Math.max(0, Math.sin(t * 3.2)) * (Math.sin(t * 0.8) > 0.2 ? 0.3 : 0); parcel.rotation.y = 0.5 + Math.sin(t * 0.8) * 0.4; }; } },
  /* The cars exist, the drivers exist, the orders never stop. Then the helm turns, and every vehicle falls into line. */
  "about-helm": {
    shots: [[[2.6, 1.5, 7.2], [1.6, 0.6, 1.4], 38], [[-5.8, 2.6, 7], [-0.6, 0.6, 0.6], 38], [[4.6, 8.6, 9.6], [0, 0.4, 0.4], 36], [[1.2, 5, 11.6], [0, 1.5, 0], 34]],
    run: ({ scene, near }) => {
      const wheel = near(0, 0, 2.35), hub = scene.children.find((o) => o !== wheel && Math.abs(o.position.y - 2.35) < 0.01)!, cars = scene.children.filter((o) => (o as THREE.Mesh).geometry?.userData.kind === "vehicle"); wheel.rotation.order = hub.rotation.order = "YXZ"; let turn = 0;
      const free = cars.map((_, i) => ({ x: Math.sin(i * 2.4) * 5.2, z: Math.cos(i * 1.7) * 3.4 + 0.8, a: i * 1.9, s: 1 + (i % 4) * 0.22 }));
      return ({ p, t, dt, spin }) => {
        const o = seg(p, 0.66, 0.9); turn += dt * (0.12 + o * 0.5); const a = turn + spin * 2.4 + o * 3.4; wheel.rotation.z = hub.rotation.z = -a;
        cars.forEach((m, i) => {
          const f = free[i]!; f.a += Math.sin(t * 0.8 + i * 2.3) * dt * 1.6; f.x += Math.cos(f.a) * f.s * dt; f.z -= Math.sin(f.a) * f.s * dt;
          if (Math.hypot(f.x / 6.4, (f.z - 0.8) / 4.6) > 1) f.a = Math.atan2(f.z - 0.8, -f.x) + Math.sin(i) * 0.5; if (Math.hypot(f.x, f.z) < 1.9) f.a = Math.atan2(-f.z, f.x);
          const r = (i / 12) * Math.PI * 2 + a * 0.32, gx = Math.cos(r) * 4.2, gz = Math.sin(r) * 3.1 + 0.4, ga = -Math.atan2(Math.cos(r) * 3.1, -Math.sin(r) * 4.2); let da = (ga - f.a) % (Math.PI * 2); if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
          m.position.set(lerp(f.x, gx, o), 0, lerp(f.z, gz, o)); m.rotation.y = f.a + da * o;
        });
        for (let n = 0; n < 4; n++) for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) { // they make room for each other
          const u = cars[i]!.position, v = cars[j]!.position, x = v.x - u.x, z = v.z - u.z, d = Math.hypot(x, z) || 0.01, k = ((1.35 - d) / d) * 0.5; if (k > 0) { u.x -= x * k; u.z -= z * k; v.x += x * k; v.z += z * k; free[i]!.x -= x * k * (1 - o); free[i]!.z -= z * k * (1 - o); free[j]!.x += x * k * (1 - o); free[j]!.z += z * k * (1 - o); }
        }
      };
    },
  },
  /* One day: the sun crosses the sky and the parcel crosses the city under it. */
  "same-day": {
    shots: [[[-5, 4.4, 10.6], [-7, 0.4, 2.8], 34], [[-5.4, 3, 8.6], [-1.6, 0.7, 2.6], 36], [[5.6, 4.6, 8.4], [1.4, 0.5, 1], 35], [[9.6, 3.2, 7.2], [6.6, 0.5, 0.4], 34]],
    run: ({ near, sun, sky, scene }) => {
      const car = near(-1.7, 3.35, 0), box = near(-1.8, 3.35, 0.9), bike = near(4.2, 0.45), way = curve([[-9, 3.4], [-4, 3.4], [-1.6, 3.2], [1, 0.75], [3, 0.45], [9.5, 0.45]]), dawn = col("#FFE3D3", "#E9EEFC"), dusk = col("#E9EEFC", "#FFC9B0"), warm = col("#FFD9A8", "#FFFFFF"); scene.add(sun.target); scene.children.forEach((o) => { if ((o as THREE.Mesh).isMesh && o.position.z > 5.5) o.visible = false; }); // the front row would stand between the camera and the road
      return ({ p, t }) => {
        const u = 0.1 + seg(p, 0.1, 0.92) * 0.72; ride(car, way, u, t); const q = seg(p, 0.9, 1); hop(box, [car.position.x - 0.1, 0.9, car.position.z], [car.position.x + 0.3, 0, 1.7], q, 1); box.rotation.y = car.rotation.y; bike.position.x = Math.max(4.2, car.position.x + 3.2) + Math.sin(t * 0.5) * 0.25; // always ahead of the car, never through it
        sun.position.set(lerp(-11, 11, p), 2.6 + Math.sin(p * Math.PI) * 7, 6.5); sun.color.copy(warm(Math.sin(p * Math.PI) * 1.5)); sky(p < 0.5 ? dawn(p * 2.4) : dusk((p - 0.62) * 2.6));
      };
    },
  },
  /* Collected by day, sorted by night, delivered in the morning. */
  "next-day": {
    shots: [[[6.5, 5.6, 9.4], [0.7, 0.6, 0.1], 33], [[1.4, 3.6, 7.2], [1.3, 0.5, 0.8], 34], [[7.4, 3.4, 6.6], [2.8, 0.7, 0.9], 34], [[9.6, 4, 9.6], [5.6, 0.7, 0.4], 35]],
    run: ({ near, sun, sky, scene }) => {
      const van = near(3.9, 1.3), boxes = Array.from({ length: 9 }, (_, i) => near(0.5 + (i % 3) * 0.7, 0.5 + Math.floor(i / 3) * 0.7)), home = boxes.map((b) => b.position.clone()), shop: V = [-1.6, 0.5, 1], door: V = [3.7, 0.7, 1.7], out = curve([[3.9, 1.3], [4.7, 0.2], [6.4, 0.5], [12, 1]]), dark = col("#E6E9F6", "#8792D6"), hemi = scene.children.find((o) => (o as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight | undefined, s0 = sun.intensity, h0 = hemi?.intensity ?? 1, r0 = van.rotation.y;
      return ({ p, t }) => {
        const night = seg(p, 0.22, 0.4) * (1 - seg(p, 0.68, 0.82)); sky(dark(night)); sun.intensity = s0 * (1 - night * 0.72); if (hemi) hemi.intensity = h0 * (1 - night * 0.3);
        boxes.forEach((b, i) => { const a = seg(p, i * 0.018, 0.1 + i * 0.018), z = seg(p, 0.44 + i * 0.024, 0.54 + i * 0.024); if (z > 0) hop(b, home[i]!, door, z, 1.5); else hop(b, shop, home[i]!, a, 1.6); b.visible = a > 0.01 && z < 0.99; });
        const g = seg(p, 0.78, 1); if (g > 0.001) ride(van, out, g * 0.72, t); else { van.position.set(3.9, 0, 1.3); van.rotation.y = r0; }
      };
    },
  },
  /* The parcel goes one way, the cash comes back the other. */
  "cash-on-delivery": {
    shots: [[[2.2, 3.7, 8.8], [0.2, 0.95, -0.2], 33], [[1.9, 2.4, 5.6], [0.3, 1.4, 0], 34], [[-1.8, 2.6, 7.2], [-0.8, 0.9, 0.6], 34], [[-3.6, 3.4, 9], [-1.1, 1, 0.5], 33]],
    run: ({ near, scene }) => {
      const box = near(0.15, 0.1), driver = near(-0.75, 0), buyer = near(1.05, 0), coins = scene.children.filter((o) => o.position.z > 1.25 && o.position.z < 1.45 && o.position.x < -1), home = coins.map((o) => o.position.clone());
      return ({ p, t }) => {
        const g = seg(p, 0.26, 0.46); hop(box, [-0.3, 1.05, 0.16], [0.6, 1.05, 0.16], g, 0.5); box.rotation.y = 0.2 + g * 0.8; driver.position.y = Math.abs(Math.sin(t * 2)) * 0.03; buyer.position.y = Math.abs(Math.sin(t * 2 + 1)) * 0.03 + Math.sin(on((p - 0.44) * 8) * Math.PI) * 0.22;
        coins.forEach((o, i) => { const q = seg(p, 0.46 + i * 0.022, 0.6 + i * 0.022); hop(o, [1.6, 1.3, 0.35], home[i]!, q, 1.7); o.rotation.x = (1 - q) * 9; o.visible = q > 0.004; });
      };
    },
  },
  /* Same districts, same hour: three lines that never miss a beat. */
  "scheduled-routes": {
    shots: [[[0.4, 12, 7.2], [0, 0, 0.2], 34], [[-6.4, 2.3, 4.6], [0.6, 0.4, 0.6], 37], [[5.5, 8.5, 9], [0, 0, 0], 33], [[7.6, 2.6, 6.8], [0.4, 0.5, 1.2], 35]],
    run: ({ near }) => { const v = [near(-3, -2.6), near(-0.4, 0), near(2.2, 2.6)]; return ({ p, t }) => v.forEach((o, i) => { o.position.x = ((((-3 + i * 2.6 + 9.5 + t * (0.9 + i * 0.16) + p * (9 + i * 3)) % 19) + 19) % 19) - 9.5; o.position.y = Math.sin(t * 11 + i) * 0.008; }); },
  },
  returns: {
    shots: [[[5.4, 3.4, 7.4], [2.7, 0.7, 0.2], 34], [[3, 5.8, 9.8], [0.6, 0.5, 0.6], 34], [[-1.2, 3, 8.2], [-0.8, 0.5, 1.4], 35], [[-4.8, 3.2, 6.6], [-2.8, 0.8, 0.2], 34]],
    run: ({ near }) => {
      const van = near(0.1, 2.45), box = near(3, 0.5), shop = near(-2.5, 1), way = curve([[3.1, 0.9], [2, 2.2], [-0.2, 2.6], [-1, 2.7]]), end = shop.position.clone();
      return ({ p, t }) => { const u = seg(p, 0.2, 0.84); ride(van, way, u, t); hop(box, [3, 0, 0.1], [van.position.x, 0.55, van.position.z], seg(p, 0.08, 0.2), 1.3); box.visible = p < 0.2; hop(shop, [van.position.x, 0.55, van.position.z], end, seg(p, 0.84, 0.96), 1.4); shop.visible = p > 0.84; };
    },
  },
  "intercity-freight": {
    shots: [[[-4, 3.4, 9.4], [-7.2, 0.8, -1], 35], [[-5.6, 2, 5.6], [-0.4, 0.8, 0.2], 40], [[7, 6, 12.4], [2.6, 0.6, 0.4], 34], [[14.6, 3.4, 9.8], [10.4, 0.9, 1.8], 35]],
    run: ({ near, c }) => {
      const load = near(0.3, 0.55), cab = near(2.45, 1.12), way = curve([[-24, -5], [-6, -1], [4, 1.6], [16, 2.6], [24, 3]], 0.2), len = way.getLength(); for (let i = 0; i < 26; i++) { const g = way.getPointAt((i + 0.5) / 26); if (i % 2) c.add(new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8), g.x, g.z + 1.1, 0, 1, 0.25); }
      return ({ p, t }) => { const u = lerp(0.3, 0.72, p); ride(load, way, u, t, 0.28); ride(cab, way, u + 2.24 / len, t, 0); };
    },
  },
  /* The price goes up floor by floor, each as tall as its share of the bill. */
  "price-tower": {
    shots: [[[4.6, 2.2, 7.6], [0, 0.7, 0], 34], [[-4.4, 2.6, 8], [0, 1.1, 0], 34], [[5.6, 3.8, 8.6], [0, 1.6, 0], 34], [[-5.4, 4.6, 8.8], [0, 2, 0], 34], [[3.8, 5.8, 9], [0, 2.4, 0], 34], [[6.4, 5.2, 11], [0, 2.2, 0], 34]],
    run: ({ get, data }) => {
      const H = towerHeights(data?.length === 6 ? data : TOWER), slabs = H.map((_, i) => get(`slab${i}`)), crown = get("crown"), car = get("car"), van = get("van"), base = H.map((_, i) => 0.14 + H.slice(0, i).reduce((a, x) => a + x, 0));
      return ({ b, t }) => {
        slabs.forEach((s, i) => { const q = i ? on((b - i + 0.42) / 0.5) : 1, fall = q < 0.72 ? 1 - (q / 0.72) ** 2 : Math.sin(((q - 0.72) / 0.28) * Math.PI) * 0.03; s.scale.y = H[i]! - 0.03; s.position.y = base[i]! + H[i]! / 2 + fall * 6.5; s.rotation.y = fall * 0.9; s.visible = q > 0.01; });
        const top = H.reduce((a, h, i) => a + h * (i ? on((b - i + 0.06) / 0.14) : 1), 0.14); crown.position.y += (top - crown.position.y) * 0.3; crown.rotation.y = 0.35 + t * 0.25; car.position.x = ((t * 0.9 + 8) % 20) - 10; van.position.x = 10 - ((t * 0.7 + 5) % 20);
      };
    },
  },
  /* A shop opens, gets its pin, packs a parcel, and the van leaves with it. */
  "first-order": {
    shots: [[[2, 4.6, 11.2], [0.2, 1.15, 0], 33], [[3.8, 2.9, 7.6], [0.7, 1, 0.4], 34], [[-2.8, 2.9, 6.8], [-0.5, 0.9, 1], 34], [[3, 4.4, 12.4], [1.2, 0.9, 1], 34]],
    run: ({ get }) => {
      const shop = get("shop"), mark = get("pin"), box = get("parcel"), label = get("label"), van = get("van"), side = [get("left"), get("right")], spot: V = [-0.7, 0, 1.55], out = curve([[-9, 3], [1.4, 3], [13, 3]], 0);
      return ({ b, t }) => {
        side.forEach((o, i) => grow(o, on(b * 2.4 + 0.45 - i * 0.12))); shop.scale.y = 2.7 * (1 + Math.sin(on(b * 2.2) * Math.PI) * 0.1); mark.position.y = 0.1 + (1 - back((b - 0.72) / 0.36)) * 5 + Math.abs(Math.sin(t * 2.2)) * 0.1 * on(b - 1.1); mark.visible = b > 0.74; mark.rotation.y = t * 0.8;
        const van1 = on((b - 2.86) / 0.3), go = on((b - 3.62) / 0.6), pack = on((b - 3.22) / 0.34), land = on((b - 1.7) / 0.3); if (go > 0) ride(van, out, 0.47 + go * go * 0.5, t); else ride(van, out, 0.06 + (1 - (1 - van1) ** 3) * 0.41, t); van.visible = van1 > 0;
        const roof: V = [van.position.x - 0.3, 0.55, van.position.z]; if (pack > 0) hop(box, spot, roof, pack, 2.2); else { box.position.set(spot[0], (1 - land * land) * 5, spot[2]); } box.visible = land > 0 && pack < 0.97; box.rotation.y = 0.25 + pack * 3;
        const q = on((b - 2.62) / 0.3); label.visible = q > 0 && pack < 0.97; label.position.set(box.position.x, box.position.y + 0.78 + (1 - q * q) * 2.4, box.position.z); label.rotation.y = box.rotation.y; label.scale.setScalar(1 + (1 - q) * 1.3);
      };
    },
  },
  /* One road, four gates: the phone, the papers, the stamp, and the switch that starts the shift. */
  "first-shift": {
    shots: [[[1.8, 3.4, 10.4], [0.7, 1.4, -0.6], 34], [[-1.4, 2.7, 9.2], [0.9, 1.3, -0.8], 35], [[3.2, 3.6, 9], [0.7, 1.1, -0.9], 35], [[0.8, 2.9, 9.8], [0.8, 1.3, -0.6], 35]],
    chase: ({ b }) => { const i = Math.min(3, Math.floor(b)), f = seg(b - i, 0.62, 1); return [(i + (i < 3 ? f : 0)) * PLOT, 0, 0]; },
    run: ({ get, sun, scene }) => {
      const car = get("car"), ph = get("phone"), pa = get("papers"), st = get("stamp"), mark = get("mark"), knob = get("toggle-knob"), track = get("toggle-track") as THREE.Mesh, tone = col(C.night, C.carbon), sx = sun.position.x; scene.add(sun.target); let last = 0, wheel = 0;
      return ({ b, t, dt }) => {
        const i = Math.min(3, Math.floor(b)), f = seg(b - i, 0.62, 1), want = (i + (i < 3 ? f : 0)) * PLOT - 1.6 + (b > 3.6 ? (b - 3.6) * 9 : 0); car.position.x = lerp(car.position.x, want, on(dt * 7)); wheel = car.position.x - last; last = car.position.x; car.rotation.z = clamp(wheel * 0.25, -0.06, 0.06); car.position.y = Math.sin(t * 12) * 0.01;
        sun.position.x = sx + want; sun.target.position.x = want; ph.rotation.y = -0.18 + Math.sin(t * 0.9) * 0.1; ph.position.y = 2.15 + Math.sin(t * 1.4) * 0.06; pa.rotation.set(0, 0.16 + Math.sin(t) * 0.08, on(b - 0.7) * 0.03); pa.position.y = 1.7 + (1 - back((b - 0.62) / 0.4)) * 5;
        const hit = on((b - 2.12) / 0.2), up = on((b - 2.4) / 0.25); st.position.y = lerp(lerp(3.6, 0.32, hit * hit), 2.6, up); mark.visible = hit > 0.97; const sw = seg(b, 3.16, 3.42); knob.position.x = lerp(-0.85, 0.85, sw); (track.material as THREE.MeshStandardMaterial).color.copy(tone(sw));
      };
    },
  },
  /* Merchant on one side, driver on the other. The parcel changes hands in the doorway. */
  meet: {
    shots: [[[0, 5.4, 16.4], [0, 1.5, 0], 34], [[0, 4.9, 15.8], [0, 1.6, 0], 34], [[0, 4.7, 15.4], [0, 1.6, 0], 34], [[0, 4.5, 15], [0, 1.6, 0], 34], [[0, 2.9, 10.4], [0, 1.3, 0.9], 35]],
    run: ({ get, narrow }) => {
      const a = [0, 1, 2, 3].map((i) => get(`a${i}`)), d = [0, 1, 2, 3].map((i) => get(`b${i}`)), door = get("door"); if (narrow) [...a, ...d].forEach((o) => { o.position.x *= 0.56; o.scale.multiplyScalar(0.72); }); const box = get("parcel"), car = get("car"), way = curve([[17, 1.5], [1.9, 1.5]], 0);
      return ({ b, t }) => {
        for (const set of [a, d]) set.forEach((o, i) => { const q = Math.min(i ? on((b - i + 0.2) / 0.28) : 1, 1 - on((b - i - 0.8) / 0.16)); grow(o, q); o.rotation.y = Math.sin(t * 1.1 + i) * 0.22; o.position.y = (o.userData.h ??= o.position.y) + Math.sin(t * 1.6 + i) * 0.07; });
        ride(car, way, 0.16 + seg(b, 0.2, 3.7) * 0.84, t); const open = seg(b, 3.7, 4.1), pass = seg(b, 4.15, 4.6); door.rotation.y = -open * 2; hop(box, [lerp(-3.4, -1.15, seg(b, 2.8, 3.7)), 0, 1.5], [car.position.x + 0.15, 1.05, 1.5], pass, 1.1); box.rotation.y = 0.2 + pass * 2.6;
      };
    },
  },
  egypt: country, "saudi-arabia": country, "united-arab-emirates": country, oman: country, bahrain: country, kuwait: country, qatar: country,
  /* Pictures that move where they stand. Their first shot is the scene's own camera, so nothing jumps when they wake. */
  track: { shots: [], run: ({ near }) => { const van = near(-0.2, 0.05), ball = near(3.1, 0, 2.3), cone = near(3.1, 0, 1.5); return ({ p, t }) => { const y = Math.abs(Math.sin(t * 1.8)) * 0.28; van.position.x = -0.2 + seg(t, 0.4, 3.4) * 1.5 + seg(p, 0.6, 1) * 0.8; ball.position.y = 2.3 + y; cone.position.y = 1.5 + y; }; } },
  platform: { shots: [], run: ({ scene }) => { const m = scene.children.filter((o) => (o as THREE.Mesh).isMesh && o.position.y > 0.2).map((o) => ({ o, y: o.position.y, i: Math.floor((o.position.y - 0.2) / 0.95), x: o.position.x, z: o.position.z })); return ({ p, t, px }) => { const k = seg(p, 0.35, 0.9); m.forEach(({ o, y, i, x, z }) => { const s = (i - 2) * (k * 0.42 + px * 0.12); o.position.set(x + s, y + i * k * 0.2 + Math.sin(t * 1.1 + i * 0.8) * 0.05, z - s * 0.5); }); }; } },
  contact: { shots: [], run: ({ scene }) => { const e = scene.children.find((o) => (o as THREE.Group).isGroup)!, bike = scene.children.find((o) => (o as THREE.Mesh).geometry?.userData.kind === "vehicle")!, bx = bike.position.x; return ({ t, px, py }) => { e.position.y = 1.75 + Math.sin(t * 1.3) * 0.1; e.rotation.set(-0.12 + py * 0.16, 0.32 + px * 0.45, -0.07 + Math.sin(t * 0.9) * 0.03); bike.position.x = bx + Math.sin(t * 0.5) * 0.5; }; } },
};

/** Vehicles idle and palms sway in any scene that has no story of its own. */
const idle = (k: Kit) => { const cars: THREE.Object3D[] = [], palms: THREE.Object3D[] = []; k.scene.children.forEach((o) => { const kind = (o as THREE.Mesh).geometry?.userData.kind; if (kind === "vehicle") cars.push(o); if (kind === "palm") palms.push(o); }); const home = cars.map((o) => o.position.clone()); return ({ p, t }: Frame) => { cars.forEach((o, i) => { const d = Math.sin(t * 0.45 + i * 1.7) * 0.3 + (p - 0.5) * 1.4 * (i % 2 ? 0.6 : 1); o.position.set(home[i]!.x + Math.cos(o.rotation.y) * d, home[i]!.y + Math.sin(t * 11 + i) * 0.006, home[i]!.z - Math.sin(o.rotation.y) * d); }); palms.forEach((o, i) => { o.rotation.z = Math.sin(t * 1.2 + i) * 0.035; }); }; };

/** Starts a world. `film` walks the camera through the shots; otherwise the camera stays on the picture and leans with the pointer. */
export function start(name: string, film: boolean, aspect: number, shadow: number, data?: number[]) {
  const { scene, cam, sun, ctx: c } = compose(name, "light", 1.33, shadow), f = FILMS[name], from = cam.position.clone(), aim = new THREE.Vector3(), fov = cam.fov; cam.getWorldDirection(aim); aim.multiplyScalar(-from.y / Math.min(-0.2, aim.y) * 0.86).add(from);
  const k: Kit = { narrow: aspect < 0.8, scene, c, sun: sun as THREE.DirectionalLight, data, get: (n) => { const o = scene.getObjectByName(n); if (!o) throw new Error(`${name}: no ${n}`); return o; }, near: (x, z, y) => { let best = scene.children[0]!, d = Infinity; for (const o of scene.children) { if (!(o as THREE.Mesh).isMesh) continue; const e = Math.hypot(o.position.x - x, o.position.z - z) + (y === undefined ? 0 : Math.abs(o.position.y - y) * 2); if (e < d) { d = e; best = o; } } return best; }, sky: (x) => { (scene.background as THREE.Color).set(x); scene.fog?.color.set(x); } };
  const step = (f?.run ?? idle)(k), A = new THREE.Vector3(), B = new THREE.Vector3(), pos = new THREE.Vector3(), look = new THREE.Vector3(), lean = new THREE.Vector2(), up = new THREE.Vector3(0, 1, 0), side = new THREE.Vector3();
  const frame = (x: Frame) => {
    step(x); lean.x += (x.px - lean.x) * Math.min(1, x.dt * 3); lean.y += (x.py - lean.y) * Math.min(1, x.dt * 3); let F = fov;
    if (film && f?.shots.length) { const S = f.shots, n = S.length, at = on(x.p) * (n - 1), i = Math.min(n - 2, Math.floor(at)), q = seg(at - i, 0.25, 0.95), a = S[i]!, b = S[i + 1]!; pos.copy(A.fromArray(a[0])).lerp(B.fromArray(b[0]), q); look.copy(A.fromArray(a[1])).lerp(B.fromArray(b[1]), q); F = lerp(a[2] ?? 33, b[2] ?? 33, q); if (f.chase) { A.fromArray(f.chase(x)); pos.add(A); look.add(A); } }
    else { pos.copy(from); look.copy(aim); side.copy(pos).sub(look).applyAxisAngle(up, (x.p - 0.5) * -0.2); pos.copy(look).add(side); }
    side.copy(pos).sub(look); const r = side.length(); side.applyAxisAngle(up, -lean.x * (film ? 0.05 : 0.11)); side.y += lean.y * r * 0.035; pos.copy(look).add(side); cam.position.copy(pos); cam.up.copy(up); cam.lookAt(look); return F;
  };
  return { scene, cam, sun, frame, paper: film && !!f?.paper };
}
