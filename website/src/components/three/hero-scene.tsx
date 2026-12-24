"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "next-themes";
import { City, lightRig } from "@/three/city";
import type { Theme } from "@/three/kit";
import { tokens } from "@/config/tokens";
export type HeroProps = { onReady: () => void; onTurn: () => void };
const smooth = (t: number) => t * t * (3 - 2 * t);
function World({ theme, onReady, onTurn }: HeroProps & { theme: Theme }) {
  const { scene, camera, gl, size } = useThree(), low = size.width < 700, city = useMemo(() => new City(theme, low ? 130 : 280), [theme, low]), st = useRef({ t: 0, turn: 0, said: false, ready: false, p: 0, ndc: new THREE.Vector2(9, 9), look: new THREE.Vector3() }), ray = useMemo(() => new THREE.Raycaster(), []), plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  useEffect(() => {
    scene.add(city.group); const sun = lightRig(scene, theme, 17, low ? 1024 : 2048), lights = scene.children.filter((c) => (c as THREE.Light).isLight), bg = new THREE.Color(tokens[theme].bg); scene.fog = new THREE.Fog(bg, 24, 46); gl.setClearColor(bg, 0);
    const s = st.current, mv = (e: PointerEvent) => { const r = gl.domElement.getBoundingClientRect(); s.ndc.set(((e.clientX - r.x) / r.width) * 2 - 1, -((e.clientY - r.y) / r.height) * 2 + 1); }; addEventListener("pointermove", mv, { passive: true });
    return () => { removeEventListener("pointermove", mv); scene.remove(city.group, ...lights); sun.shadow.map?.dispose(); city.dispose(); };
  }, [city, scene, gl, theme, low]);
  useFrame((_, raw) => {
    const s = st.current, dt = Math.min(raw, 0.05), rtl = document.documentElement.dir === "rtl"; s.t += dt; if (!s.ready) { s.ready = true; onReady(); }
    if (s.t > 1.5) { if (!s.said) { s.said = true; onTurn(); } s.turn = Math.min(1, s.turn + dt / 1.6); } city.order = s.turn;
    ray.setFromCamera(s.ndc, camera); if (Math.abs(s.ndc.x) <= 1 && ray.ray.intersectPlane(plane, ray.ray.origin.clone())) { const h = new THREE.Vector3(); ray.ray.intersectPlane(plane, h); city.pointer.lerp(h, 0.12); }
    city.update(s.t, dt);
    const host = gl.domElement.closest<HTMLElement>("[data-hero]"), max = host ? host.offsetHeight - innerHeight : innerHeight, want = THREE.MathUtils.clamp(scrollY / Math.max(1, max), 0, 1); s.p += (want - s.p) * Math.min(1, dt * 7); const e = smooth(s.p), back = city.along(-1.75), ahead = city.along(0.7), k = low ? 1.35 : 1, side = rtl ? -1 : 1;
    const far = new THREE.Vector3(13 * k * side, 14 * k, 15 * k), over = 1 - (1 - e) ** 2.4, down = e ** 1.35;
    // Over the road first, down between the buildings last: the camera never passes through a wall.
    camera.position.set(far.x + (back.x - far.x) * over, far.y + (1.2 - far.y) * down, far.z + (back.z - far.z) * over); const aim = new THREE.Vector3(low ? 0 : 4.6 * side, low ? 4.6 : -0.6, low ? 0 : -4.6).lerp(new THREE.Vector3(ahead.x, 0.72, ahead.z), over); camera.lookAt(aim);
    const cam = camera as THREE.PerspectiveCamera; cam.fov = 34 + e * 22; cam.setViewOffset(size.width, size.height, low ? 0 : -side * size.width * 0.23 * over, low ? -size.height * 0.07 * over : 0, size.width, size.height); cam.updateProjectionMatrix();
  });
  return null;
}
export default function HeroScene(p: HeroProps) {
  const { resolvedTheme } = useTheme(), theme: Theme = resolvedTheme === "dark" ? "dark" : "light", vis = useRef(true);
  useEffect(() => { const f = () => { vis.current = !document.hidden; }; document.addEventListener("visibilitychange", f); return () => document.removeEventListener("visibilitychange", f); }, []);
  return <Canvas shadows="percentage" dpr={[1, 1.6]} gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }} camera={{ fov: 34, near: 0.1, far: 80, position: [13, 14, 15] }} onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.02; }}><World key={theme} theme={theme} {...p} /></Canvas>;
}
