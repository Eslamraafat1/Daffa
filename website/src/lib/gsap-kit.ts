"use client";
import { gsap } from "gsap"; import { ScrollTrigger } from "gsap/ScrollTrigger"; import { SplitText } from "gsap/SplitText"; import { Flip } from "gsap/Flip"; import { MotionPathPlugin } from "gsap/MotionPathPlugin"; import { DrawSVGPlugin } from "gsap/DrawSVGPlugin"; import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
gsap.registerPlugin(ScrollTrigger, SplitText, Flip, MotionPathPlugin, DrawSVGPlugin, MorphSVGPlugin);
ScrollTrigger.config({ ignoreMobileResize: true });
if (typeof document !== "undefined") document.fonts.ready.then(() => ScrollTrigger.refresh());
/** Arabic is split by word or line only: per-letter splitting breaks its joined shapes. */
export function split(el: Element, by: "words" | "lines" = "words", mask = true) { return SplitText.create(el, { type: by === "lines" ? "lines" : "words,lines", mask: mask ? "lines" : undefined, linesClass: "split-line", aria: "auto" }); }
export { gsap, ScrollTrigger, SplitText, Flip };
