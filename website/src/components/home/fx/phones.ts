import type { FxSetup } from "../fx";
/** One phone turns while its screen changes, then a second one steps out from behind it: same app, other half of the job. */
const setup: FxSetup = ({ gsap }, el) => {
  const A = el.querySelector<HTMLElement>("[data-phone=m]")!, B = el.querySelector("[data-phone=d]"), sa = gsap.utils.toArray<HTMLElement>("[data-phone=m] [data-shot]", el), sb = gsap.utils.toArray<HTMLElement>("[data-phone=d] [data-shot]", el), tm = el.querySelector("[data-side=m]"), td = el.querySelector("[data-side=d]"), field = el.querySelector("[data-field]"), dir = document.documentElement.dir === "rtl" ? -1 : 1, low = innerWidth < 1024;
  // Side by side, both phones must fit whole: they shrink on a narrow screen, and never step further than their own half.
  const fit = () => (low ? Math.min(1, (innerWidth - 36) / (2 * A.offsetWidth)) : 1), step = () => (A.offsetWidth * fit()) / 2 + (low ? 6 : 18), shut = "inset(100% 0% 0% 0%)", open = "inset(0% 0% 0% 0%)";
  gsap.set(B, { zIndex: -1 }); gsap.set([...sa.slice(1), ...sb.slice(1)], { clipPath: shut }); gsap.set(td, { autoAlpha: 0, y: 40 });
  const tl = gsap.timeline({ defaults: { ease: "power1.inOut" }, scrollTrigger: { trigger: el, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true } });
  const next = (x: HTMLElement | undefined, at: number) => x && tl.fromTo(x, { clipPath: shut }, { clipPath: open, duration: 0.3, immediateRender: false }, at);
  tl.fromTo(A, { rotateY: -38 * dir, rotateX: 16 }, { rotateY: 26 * dir, rotateX: 5, duration: 2 }, 0).fromTo(B, { rotateY: -38 * dir, rotateX: 16, scale: 0.94, autoAlpha: 0 }, { rotateY: 26 * dir, rotateX: 5, duration: 2 }, 0).set(B, { autoAlpha: 1 }, 1.95);
  next(sa[1], 0.6); next(sa[2], 1.35);
  tl.to(field, { scaleX: 1, duration: 0.9 }, 2.05).to(A, { x: () => -step() * dir, scale: fit, rotateY: 17 * dir, duration: 1 }, 2).to(B, { x: () => step() * dir, scale: fit, rotateY: -17 * dir, duration: 1 }, 2).to(tm, low ? { autoAlpha: 0, y: -30, duration: 0.4 } : { duration: 0.1 }, 2).to(td, { autoAlpha: 1, y: 0, duration: 0.5 }, 2.45);
  next(sa[3], 3.3); next(sb[1], 3.1); next(sb[2], 3.7); tl.to([A, B], { rotateY: 0, rotateX: 0, duration: 1.4 }, 3.1).to({}, { duration: 0.3 });
};
export default setup;
