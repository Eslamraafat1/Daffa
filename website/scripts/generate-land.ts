/** Turns public-domain Natural Earth outlines into the printed dots of the globe. Run: npx tsx scripts/generate-land.ts */
import { readFileSync, writeFileSync } from "node:fs";
import { feature } from "topojson-client";
const topo = JSON.parse(readFileSync("node_modules/world-atlas/countries-50m.json", "utf8")), ISO = ["818", "682", "784", "512", "048", "414", "634"];
type Ring = [number, number][]; const polys: { g: number; rings: Ring[]; box: number[] }[] = [];
for (const f of (feature(topo, topo.objects.countries) as unknown as { features: { id: string; geometry: { type: string; coordinates: Ring[] | Ring[][] } }[] }).features) { const g = ISO.indexOf(f.id) + 1, list = (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates) as Ring[][]; for (const rings of list) { const xs = rings[0]!.map((p) => p[0]), ys = rings[0]!.map((p) => p[1]); polys.push({ g, rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }); } }
const inside = (x: number, y: number, r: Ring) => { let k = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[i]!, [c, d] = r[j]!; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) k = !k; } return k; };
const at = (x: number, y: number) => { for (const p of polys) if (x >= p.box[0]! && x <= p.box[2]! && y >= p.box[1]! && y <= p.box[3]! && inside(x, y, p.rings[0]!) && !p.rings.slice(1).some((r) => inside(x, y, r))) return p.g; return -1; };
const near = (x: number, y: number) => x > 18 && x < 68 && y > 8 && y < 42, out: number[] = [], add = (step: number, fine: boolean) => { let row = 0; for (let y = -58; y < 80; y += step, row++) { const dx = step / Math.cos((y * Math.PI) / 180); for (let x = -180 + (row % 2) * dx * 0.5; x < 180; x += dx) { if (near(x, y) !== fine) continue; const g = at(x, y); if (g >= 0) out.push(Math.round(x * 100), Math.round(y * 100), g); } } };
add(1.55, false); add(0.62, true);
const buf = Buffer.alloc((out.length / 3) * 5); for (let i = 0, o = 0; i < out.length; i += 3, o += 5) { buf.writeInt16LE(out[i]!, o); buf.writeInt16LE(out[i + 1]!, o + 2); buf.writeUInt8(out[i + 2]!, o + 4); }
writeFileSync("public/data-land.json", JSON.stringify({ source: "Natural Earth, public domain", dots: buf.toString("base64") })); console.log(out.length / 3, "dots", buf.length, "bytes");
