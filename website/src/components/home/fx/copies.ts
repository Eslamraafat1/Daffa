import type { FxSetup } from "../fx";
const setup: FxSetup = ({ gsap }, el) => {
  const sheets = gsap.utils.toArray<HTMLElement>("[data-sheet]", el), tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5 } });
  sheets.forEach((s, i) => { const c = s.querySelector("[data-carbon]"); if (i === 0) { tl.fromTo(c, { x: 0, y: 0 }, { x: -9, y: -7, duration: 0.6 }, 0); return; } const at = 0.35 + (i - 1) * 1.45;
    tl.fromTo(s, { yPercent: 108, rotation: i % 2 ? 2.4 : -2.4 }, { yPercent: 0, rotation: 0, duration: 1, ease: "power2.out" }, at).fromTo(c, { x: 26, y: -22 }, { x: -9, y: -7, duration: 1 }, at).to(sheets.slice(0, i).map((x) => x.lastElementChild), { scale: 0.96, duration: 1, transformOrigin: "50% 0" }, at); const car = s.querySelector("[data-car]"); if (car) tl.fromTo(car, { xPercent: document.documentElement.dir === "rtl" ? -130 : 130 }, { xPercent: 0, duration: 0.7, ease: "power2.out" }, at + 0.6); });
  tl.to({}, { duration: 0.5 });
};
export default setup;
