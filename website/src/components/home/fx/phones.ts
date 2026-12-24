import type { FxSetup } from "../fx";
/** One phone turns while its screen changes, then a second one steps out from behind it: same app, other half of the job. */
const setup: FxSetup = ({ gsap }, el) => {
  const A = el.querySelector("[data-phone=m]"), B = el.querySelector("[data-phone=d]"), sa = gsap.utils.toArray<HTMLElement>("[data-phone=m] [data-shot]", el), sb = gsap.utils.toArray<HTMLElement>("[data-phone=d] [data-shot]", el), tm = el.querySelector("[data-side=m]"), td = el.querySelector("[data-side=d]"), field = el.querySelector("[data-field]"), dir = document.documentElement.dir === "rtl" ? -1 : 1, low = innerWidth < 900;
  gsap.set(B, { zIndex: -1 }); gsap.set(sa.slice(1), { autoAlpha: 0 }); gsap.set(sb.slice(1), { autoAlpha: 0 }); gsap.set(td, { autoAlpha: 0, y: 40 });
  const tl = gsap.timeline({ defaults: { ease: "power1.inOut" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5 } }), w = low ? 24 : 15;
  tl.fromTo(A, { rotateY: -38 * dir, rotateX: 16, xPercent: 0 }, { rotateY: 26 * dir, rotateX: 5, duration: 2 }, 0).fromTo(B, { rotateY: -38 * dir, rotateX: 16, scale: 0.94, autoAlpha: 0 }, { rotateY: 26 * dir, rotateX: 5, duration: 2 }, 0).set(B, { autoAlpha: 1 }, 1.95);
  sa.slice(1, 3).forEach((x, i) => tl.to(x, { autoAlpha: 1, duration: 0.2 }, 0.6 + i * 0.75));
  tl.to(field, { scaleX: 1, duration: 0.9 }, 2.05).to(A, { x: `${-w * dir}vw`, rotateY: 17 * dir, duration: 1 }, 2).to(B, { x: `${w * dir}vw`, rotateY: -17 * dir, scale: 1, duration: 1 }, 2).to(tm, low ? { autoAlpha: 0, y: -30, duration: 0.4 } : { duration: 0.1 }, 2).to(td, { autoAlpha: 1, y: 0, duration: 0.5 }, 2.45);
  if (sa[3]) tl.to(sa[3], { autoAlpha: 1, duration: 0.2 }, 3.3); sb.slice(1).forEach((x, i) => tl.to(x, { autoAlpha: 1, duration: 0.2 }, 3.1 + i * 0.6)); tl.to([A, B], { rotateY: 0, rotateX: 0, duration: 1.4 }, 3.1).to({}, { duration: 0.3 });
};
export default setup;
