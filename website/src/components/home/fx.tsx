"use client";
import type { CSSProperties, ReactNode } from "react";
import { useScene, type GsapKit } from "@/lib/motion";
export type FxSetup = (k: GsapKit, el: HTMLElement) => void | (() => void);
/** Section markup is server-rendered and complete. The choreography below is fetched only when its section is near. */
const FX = {
  printer: () => import("./fx/printer"), copies: () => import("./fx/copies"), road: () => import("./fx/road"), services: () => import("./fx/services"), container: () => import("./fx/container"), phones: () => import("./fx/phones"), cash: () => import("./fx/cash"), night: () => import("./fx/night"), faq: () => import("./fx/faq"),
} as const;
export function Fx({ name, as: As = "section", id, className, stage, children, label }: { name: keyof typeof FX; as?: "section" | "div"; id?: string; className?: string; stage?: string; children: ReactNode; label?: string }) {
  const ref = useScene<HTMLElement>((k, el) => { let dead = false, off: void | (() => void); const ctx = k.gsap.context(() => undefined, el); FX[name]().then((m) => { if (!dead) ctx.add(() => { off = (m.default as FxSetup)(k, el); }); }); return () => { dead = true; off?.(); ctx.revert(); }; });
  return <As ref={ref as never} id={id} aria-label={label} className={`${stage ? "stage " : ""}${className ?? ""}`} style={stage ? ({ "--stage": stage } as CSSProperties) : undefined}>{children}</As>;
}
