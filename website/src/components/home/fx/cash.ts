import type { FxSetup } from "../fx"; import { createDrawable, createTimeline, stagger, type Timeline } from "animejs"; import { isRtl } from "@/lib/motion"; import { play } from "@/lib/sound";
/* anime.js owns this sequence: the note travels, each hop writes its slip, each slip closes at zero. */
const setup: FxSetup = (_k, el) => {
  const $ = <T extends Element = HTMLElement>(s: string) => [...el.querySelectorAll<T>(s)], track = $("[data-track]")[0]!, flow = $<SVGPathElement>("[data-flow]")[0]!, bill = $("[data-bill]")[0]!, slips = $("[data-slip]"), nodes = $("[data-node]"), btn = $("[data-replay]")[0]!, draw = createDrawable(flow), len = flow.getTotalLength(), wide = () => track.offsetWidth > 0; let tl: Timeline | undefined;
  const put = (p: number) => { const q = flow.getPointAtLength(len * p), W = track.clientWidth; bill.style.transform = `translate(${((isRtl() ? 1200 - q.x : q.x) / 1200) * W}px,${q.y}px) rotate(${Math.sin(p * Math.PI * 6) * 7}deg)`; };
  const run = () => {
    tl?.revert(); const s = { p: 0 }; put(0); tl = createTimeline({ defaults: { ease: "inOutQuad" } }); tl.set(draw, { draw: "0 0" }, 0).set(slips.flatMap((x) => [...x.querySelectorAll("[data-row]")]), { opacity: 0 }, 0).set($("[data-zero]"), { opacity: 0, scale: 2 }, 0);
    slips.forEach((slip, i) => { const at = 250 + i * 1750, rows = [...slip.querySelectorAll<HTMLElement>("[data-row]")];
      if (wide()) tl!.add(s, { p: (i + 1) / 3, duration: 1000, ease: "inOutCubic", onUpdate: () => put(s.p) }, at).add(draw, { draw: `0 ${(i + 1) / 3}`, duration: 1000, ease: "inOutCubic" }, at).add(nodes[i + 1]!, { scale: [1, 1.14, 1], duration: 420, ease: "outBack" }, at + 900);
      tl!.add(rows, { opacity: [0, 1], translateX: [isRtl() ? 22 : -22, 0], duration: 320, delay: stagger(95), ease: "outCubic" }, at + 700);
      rows.forEach((r, k) => { const n = r.querySelector<HTMLElement>("[data-num]")!, v = +n.dataset.num! / 100, sign = n.textContent!.trim()[0]!, c = { v: 0 }, done = n.textContent!; tl!.add(c, { v, duration: 460, ease: "outExpo", onUpdate: () => { n.textContent = sign + c.v.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }, onComplete: () => { n.textContent = done; } }, at + 700 + k * 95); });
      tl!.add(slip.querySelector("[data-zero]")!, { opacity: 1, scale: [2, 1], duration: 340, ease: "outBack", onBegin: () => play("tick") }, at + 1220); });
  };
  if (wide()) put(0);
  const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) { io.disconnect(); run(); } }, { threshold: 0.28 }); io.observe(wide() ? track : slips[0]!); btn.addEventListener("click", run);
  return () => { io.disconnect(); btn.removeEventListener("click", run); tl?.revert(); };
};
export default setup;
