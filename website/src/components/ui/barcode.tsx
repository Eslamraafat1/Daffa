/** Decorative bars derived from a code. Real, scannable barcodes on waybills are produced by bwip-js on the server. */
export function Bars({ seed, className, n = 44 }: { seed: string; className?: string; n?: number }) {
  let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  let x = 0; const bars: [number, number][] = [];
  for (let i = 0; i < n; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; const w = 1 + (h % 3), g = 1 + ((h >>> 5) % 3); bars.push([x, w]); x += w + g; }
  return <svg viewBox={`0 0 ${x} 20`} preserveAspectRatio="none" className={className} aria-hidden="true">{bars.map(([a, w], i) => <rect key={i} className="bar" x={a} width={w} height="20" fill="currentColor" />)}</svg>;
}
