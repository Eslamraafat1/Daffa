"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "next-themes";
import { tokens } from "@/config/tokens";
type Props = { images: string[]; host: string };
const clamp = (x: number) => Math.min(1, Math.max(0, x)), ease = (x: number) => x * x * (3 - 2 * x), seg = (p: number, a: number, b: number) => ease(clamp((p - a) / (b - a)));
/** Corrugated steel as geometry, so the light finds every rib. */
function ribs(w: number, h: number, n: number, depth = 0.045) { const g = new THREE.PlaneGeometry(w, h, n * 4, 1), p = g.attributes.position!; for (let i = 0; i < p.count; i++) { const k = Math.round(((p.getX(i) + w / 2) / w) * n * 4) % 4; p.setZ(i, k === 1 || k === 2 ? depth : 0); } const f = g.toNonIndexed(); f.computeVertexNormals(); return f; }
function Box({ images, host, dark }: Props & { dark: boolean }) {
  const { scene, camera, gl, size } = useThree(), s = useRef(0), rtl = typeof document !== "undefined" && document.documentElement.dir === "rtl";
  const kit = useMemo(() => {
    const t = dark ? tokens.dark : tokens.light, W = 2.5, H = 1.72, D = 3.3, root = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: dark ? "#3D4EE8" : "#2536D9", roughness: 0.62, metalness: 0.18, side: THREE.DoubleSide, transparent: true }), frame = new THREE.MeshStandardMaterial({ color: "#1B28A8", roughness: 0.6, transparent: true }), shell = new THREE.Group(), side = ribs(D, H, 15), end = ribs(W / 2, H, 6), top = ribs(D, W, 15);
    const L = new THREE.Mesh(side, steel), R = new THREE.Mesh(side, steel), T = new THREE.Mesh(top, steel), B = new THREE.Mesh(ribs(W, H, 12), steel); L.rotation.y = -Math.PI / 2; L.position.x = -W / 2; R.rotation.y = Math.PI / 2; R.position.x = W / 2; T.rotation.set(-Math.PI / 2, 0, Math.PI / 2); T.position.y = H / 2; B.rotation.y = Math.PI; B.position.z = -D / 2; shell.add(L, R, T, B);
    const bar = (a: number, b: number, c: number, x: number, y: number, z: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, c), frame); m.position.set(x, y, z); m.castShadow = true; return m; }, posts = new THREE.Group(); for (const x of [-W / 2, W / 2]) { for (const z of [-D / 2, D / 2]) posts.add(bar(0.1, H + 0.1, 0.1, x, 0, z)); posts.add(bar(0.1, 0.1, D, x, H / 2, 0), bar(0.1, 0.1, D, x, -H / 2, 0)); } for (const z of [-D / 2, D / 2]) posts.add(bar(W, 0.1, 0.1, 0, H / 2, z), bar(W, 0.1, 0.1, 0, -H / 2, z)); shell.add(posts);
    const doors = [-1, 1].map((k) => { const g = new THREE.Group(), m = new THREE.Mesh(end, steel); m.position.x = (-k * W) / 4; g.position.set((k * W) / 2, 0, D / 2 + 0.02); g.add(m); for (const r of [0.32, 0.7]) { const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, H * 0.94, 10), new THREE.MeshStandardMaterial({ color: "#D9DDFF", roughness: 0.35, metalness: 0.5, transparent: true })); rod.position.set(-k * (W / 2) * r, 0, 0.085); g.add(rod); } shell.add(g); return g; });
    const loader = new THREE.TextureLoader(), edge = [t.pink, t.yellow, t.carbon, t.yellow, t.ink], pw = 2.12, ph = pw * 0.625, plates = images.map((src, i) => { const g = new THREE.Group(), tex = loader.load(src); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; tex.generateMipmaps = true; const body = new THREE.Mesh(new THREE.BoxGeometry(pw + 0.05, ph + 0.05, 0.055), new THREE.MeshStandardMaterial({ color: edge[i], roughness: 0.7, transparent: true })), face = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })); face.position.z = 0.03; body.castShadow = true; g.add(body, face); root.add(g); return g; });
    root.add(shell); const sun = new THREE.DirectionalLight("#fff4df", dark ? 2.1 : 2.9); sun.position.set(-3.5, 5, 4.5); const amb = new THREE.HemisphereLight("#ffffff", dark ? "#1b2260" : "#aeb7ff", dark ? 1.1 : 1.7);
    return { root, shell, doors, plates, sun, amb, D };
  }, [dark, images]);
  useEffect(() => { scene.add(kit.root, kit.sun, kit.amb); return () => { scene.remove(kit.root, kit.sun, kit.amb); kit.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; m.geometry.dispose(); for (const x of [m.material].flat()) { (x as THREE.MeshBasicMaterial).map?.dispose(); x.dispose(); } }); }; }, [scene, kit]);
  useEffect(() => { gl.setClearColor(0, 0); }, [gl]);
  useFrame((_, dt) => {
    const el = document.getElementById(host); if (!el) return; const r = el.getBoundingClientRect(), goal = clamp(-r.top / Math.max(1, r.height - innerHeight)); s.current += (goal - s.current) * Math.min(1, dt * 9); const p = s.current, low = size.width < 900, dir = rtl ? -1 : 1, n = kit.plates.length, open = seg(p, 0.01, 0.13), off = seg(p, 0.1, 0.24), at = clamp((p - 0.24) / 0.72) * (n - 1), hold = Math.floor(at) + ease(clamp((at - Math.floor(at) - 0.3) / 0.7));
    kit.doors[0]!.rotation.y = -open * 2.05; kit.doors[1]!.rotation.y = open * 2.05; kit.shell.position.set(0, off * 3.4, -off * 1.2); kit.shell.rotation.x = -off * 0.35; kit.shell.visible = off < 0.995;
    kit.shell.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m) m.opacity = 1 - seg(off, 0.55, 1); });
    kit.plates.forEach((g, i) => { const d = i - hold, inZ = kit.D / 2 - 0.45 - i * 0.6, past = clamp(-d), ahead = Math.max(0, d); g.position.set(off * (ahead * 0.3 * dir - past * 1.1 * dir), off * (ahead * 0.25 - past * 1.9), inZ * (1 - off) + off * (1.35 - ahead * 0.78 + past * 0.9)); g.rotation.set(off * past * 0.7, 0, off * past * -0.25 * dir); const a = d < 0 ? 1 - seg(past, 0.35, 0.95) : 1; g.visible = a > 0.01; g.children.forEach((c) => { ((c as THREE.Mesh).material as THREE.Material).opacity = a; }); });
    kit.root.rotation.set(0.24 - off * 0.12, (-0.56 + open * 0.14 + off * 0.17) * dir, 0); kit.root.position.set(low ? 0 : (0.95 + (1 - off) * 0.62) * dir, low ? 0.72 - (1 - off) * 0.9 : -0.02, 0);
    const cam = camera as THREE.PerspectiveCamera; cam.position.set(0, 0.35, low ? 8.4 - off * 0.9 : 6.9 - off * 1.15); cam.lookAt(0, 0, 0);
  });
  return null;
}
export default function ContainerScene(p: Props) { const { resolvedTheme } = useTheme(); return <Canvas flat dpr={[1, 1.75]} camera={{ fov: 34, near: 0.1, far: 40 }} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}><Box {...p} dark={resolvedTheme === "dark"} /></Canvas>; }
