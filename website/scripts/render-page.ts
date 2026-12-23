import * as THREE from "three"; import { render } from "../src/three/scenes";
const canvas = document.querySelector("canvas")!, r = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
(window as unknown as { draw: unknown }).draw = (n: string, t: "light" | "dark", w: number, h: number) => { r.setPixelRatio(1); render(r, n, t, w * 1.5, h * 1.5); return canvas.toDataURL("image/png"); };
