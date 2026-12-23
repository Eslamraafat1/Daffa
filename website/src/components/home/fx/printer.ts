import type { FxSetup } from "../fx"; import { play } from "@/lib/sound"; import { isRtl } from "@/lib/motion";
/* The first line leaves the slot first, so the sheet reads top to bottom while it rises. Each line is swept by the head, then fed. */
const setup: FxSetup = ({ gsap }, el) => {
  const q = gsap.utils.selector(el), paper = q<HTMLElement>("[data-paper]")[0]!, lines = q<HTMLElement>("[data-ln]"), head = q<HTMLElement>("[data-hd]")[0]!, bed = q<HTMLElement>("[data-printer]")[0]!, slot = q<HTMLElement>("[data-slot]")[0]!, led = q("[data-led]")[0]!, rtl = isRtl();
  const hidden = rtl ? "inset(-25% 0% -25% 100%)" : "inset(-25% 100% -25% 0%)", shown = "inset(-25% 0% -25% 0%)", travel = () => (rtl ? -1 : 1) * (bed.offsetWidth * 0.94 - 64), top = (n: HTMLElement) => { let y = 0, e: HTMLElement | null = n; while (e && e !== paper) { y += e.offsetTop; e = e.offsetParent as HTMLElement | null; } return y; }; let last = -1;
  const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: el, start: "top 45%", end: "bottom bottom", scrub: 0.35, invalidateOnRefresh: true, onUpdate: (s) => { const i = Math.floor(s.progress * 26); if (i !== last) { last = i; play("print"); } } } });
  gsap.set(paper, { top: "100%", bottom: "auto" }); gsap.set(lines, { clipPath: hidden });
  tl.fromTo(paper, { y: 0 }, { y: () => -(top(lines[0]!) - 2), duration: 1.1 }, 0);
  lines.forEach((ln, i) => { const at = 1.1 + i; tl.to(paper, { y: () => -(top(ln) + ln.offsetHeight + 4), duration: 0.34, ease: "power1.inOut" }, at).fromTo(ln, { clipPath: hidden }, { clipPath: shown, duration: 0.56, immediateRender: false }, at + 0.3).fromTo(head, { x: 0 }, { x: travel, duration: 0.56, immediateRender: false }, at + 0.3).to(head, { x: 0, duration: 0.12 }, at + 0.87); });
  const end = 1.1 + lines.length;
  tl.to(paper, { y: () => -paper.offsetHeight, duration: 0.7 }, end).to(led, { backgroundColor: "#5FD6A2", duration: 0.1 }, end + 0.7)
    // Tear: one corner gives first, then the sheet comes free and hangs just above the slot.
    .to(paper, { rotation: rtl ? 1.6 : -1.6, skewX: rtl ? 1.4 : -1.4, y: () => -paper.offsetHeight - 14, duration: 0.45, transformOrigin: rtl ? "100% 100%" : "0% 100%" }, end + 0.8)
    .to(paper, { rotation: rtl ? -2.6 : 2.6, skewX: 0, y: () => -paper.offsetHeight - Math.max(46, (slot.clientHeight - paper.offsetHeight) * 0.35), duration: 0.6, ease: "back.out(1.6)" }, end + 1.25).to({}, { duration: 0.5 });
};
export default setup;
