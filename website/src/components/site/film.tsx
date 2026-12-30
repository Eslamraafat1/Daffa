import type { CSSProperties, ReactNode } from "react";
import { Picture, type ImageKey } from "@/components/ui/picture";
import { cn } from "@/lib/cn";
import { Alive, FilmStage } from "./film-stage";
export type Beat = { t: string; b?: string; big?: string; /** Shown only when the scene stands still. */ still?: ReactNode };
/** Ground colour of each world, so the words sit on the same paper as the scene. */
const GROUND: Record<string, string> = { "about-helm": "#E6EAF8", "same-day": "#EDF0FA", "next-day": "#E2E6F5", "cash-on-delivery": "#F9E7ED", "scheduled-routes": "#EDF0FA", returns: "#F0F2FB", "intercity-freight": "#F1EADC", "price-tower": "#E6EAF8", "first-order": "#FBE0E8", "first-shift": "#FFEFB4", "app-film": "#FBE3EA" };
/** A tall section whose scene plays with the scroll. Without motion or 3D it is a picture and an ordinary numbered list, with every word in place. */
export function Film({ name, picture, l, title, beats, data, foot, eager }: { name: string; picture?: string; l: string; title: string; beats: Beat[]; data?: number[]; foot?: ReactNode; eager?: boolean }) {
  return (
    <section data-film="side" aria-label={title} className="stage film" style={{ "--stage": `${beats.length * 95 + 60}svh`, "--g": GROUND[name] ?? "#EDF0FA" } as CSSProperties}>
      <div className="stage-pin film-pin"><Picture name={(picture ?? name) as ImageKey} l={l} eager={eager} className="film-still" /><FilmStage name={name} beats={beats.length} data={data} flip={l === "ar"} />
        <div className="film-copy wrap"><h2 className="film-title">{title}</h2><ol className="film-beats">{beats.map((x, i) => <li key={i} data-beat={i} data-at={i ? "next" : "now"}>{x.big && <p className="film-big">{x.big}</p>}<h3 className="display film-h">{x.t}</h3>{x.b && <p className="film-b">{x.b}</p>}{x.still && <div className="motion:hidden">{x.still}</div>}</li>)}</ol>{foot}</div>
        <div aria-hidden className="film-road"><i /></div></div>
    </section>
  );
}
/** Two people, one doorway: the merchant's steps and the driver's play side by side until they meet. */
export function MeetFilm({ l, left, right, names, joint, title }: { l: string; left: Beat[]; right: Beat[]; names: [string, string]; joint: Beat; title: string }) {
  const n = left.length, side = (items: Beat[], name: string, end: boolean) => <div className={cn("meet-side", end && "meet-end")}><p className="meet-name">{name}</p><ol className="meet-list">{items.map((x, i) => <li key={i} data-beat={i} data-at={i ? "next" : "now"}><h3 className="display">{x.t}</h3><p>{x.b}</p></li>)}</ol></div>;
  return <section data-film="wide" aria-label={title} className="stage film meet" style={{ "--stage": `${(n + 1) * 95 + 40}svh`, "--g": "#FFEFB4" } as CSSProperties}><div className="stage-pin film-pin"><Picture name="meet" l={l} className="film-still" /><FilmStage name="meet" beats={n + 1} flip={l === "ar"} /><div className="wrap meet-copy">{side(left, names[0], false)}{side(right, names[1], true)}</div><div className="meet-joint" data-beat={n} data-at="next"><h3 className="display display-3">{joint.t}</h3><p>{joint.b}</p></div></div></section>;
}
/** A picture of one of our paper worlds that wakes up when it is on screen. */
export function Living({ name, l, className, sizes, eager, flip, children }: { name: ImageKey; l: string; className?: string; sizes?: string; eager?: boolean; /** Mirrors the world, for pages read from the right. */ flip?: boolean; children?: ReactNode }) {
  return <div className={cn("relative overflow-hidden", className)}><Picture name={name} l={l} eager={eager} sizes={sizes} className={cn("absolute inset-0 size-full object-cover", flip && "-scale-x-100")} /><Alive name={name} eager={eager} flip={flip} />{children}</div>;
}
