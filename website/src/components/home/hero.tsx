"use client";
import { useCallback, useRef, useState } from "react";
import { useLocale } from "next-intl";
import { Link, useRouter } from "@/i18n/routing";
import { cn } from "@/lib/cn";
import { Icon } from "../ui/icons";
import { Mark } from "../brand/logo";
import { Gate } from "../three/gate";
import { play } from "@/lib/sound";
import type { ReactNode } from "react";
const load = () => import("../three/hero-scene");
export function TrackField({ className, tone = "ink" }: { className?: string; tone?: "ink" | "white" }) {
  const l = useLocale(), router = useRouter(), [bad, setBad] = useState(false);
  return <form className={cn("flex w-full max-w-md items-stretch", className)} onSubmit={(e) => { e.preventDefault(); const c = String(new FormData(e.currentTarget).get("code") ?? "").toUpperCase().replace(/[^A-Z0-9]/g, ""); if (c.length < 8) { setBad(true); return; } router.push(`/track/${c}`); }}>
    <label className="sr-only" htmlFor="trk">{l === "ar" ? "رقم الشحنة" : "Tracking code"}</label>
    <input id="trk" name="code" dir="ltr" autoComplete="off" spellCheck={false} aria-invalid={bad} aria-describedby={bad ? "trk-e" : undefined} onInput={() => setBad(false)} placeholder={l === "ar" ? "رقم الشحنة" : "Tracking code"} className="field print min-w-0 flex-1 text-xl uppercase placeholder:font-sans placeholder:text-base placeholder:normal-case rtl:text-right" />
    <button className={cn("btn shrink-0", tone === "ink" ? "bg-ink text-bg" : "bg-white text-[#1B28A8]")}>{l === "ar" ? "تتبّع" : "Track"}</button>
    {bad && <span id="trk-e" role="alert" className="absolute mt-14 text-sm font-medium text-bad">{l === "ar" ? "الرقم أقصر من المعتاد. ستجده في رسالتك." : "That code looks short. It's in your message."}</span>}
  </form>;
}
export function Hero({ poster }: { poster: ReactNode }) {
  const l = useLocale(), ar = l === "ar", [ready, setReady] = useState(false), helm = useRef<HTMLSpanElement>(null);
  const onReady = useCallback(() => setReady(true), []), onTurn = useCallback(() => { play("tick"); helm.current?.animate([{ transform: "rotate(0)" }, { transform: `rotate(${ar ? -360 : 360}deg)` }], { duration: 1600, easing: "cubic-bezier(.7,0,.2,1)" }); }, [ar]);
  const [props] = useState(() => ({ onReady, onTurn }));
  return (
    <section id="top" data-hero className="stage relative" style={{ "--stage": "230svh" } as React.CSSProperties} aria-labelledby="h1">
      <div className="stage-pin flex min-h-[100svh] flex-col overflow-clip">
        <div className={cn("absolute inset-0 transition-opacity duration-700", ready && "opacity-0")}>{poster}</div>
        <Gate load={load} props={props} eager className="absolute inset-0" />
        <div aria-hidden className="hero-wash absolute inset-0" />
        <div className="wrap pointer-events-none relative flex flex-1 flex-col pb-28 pt-[104px] md:justify-center md:pb-24">
          <h1 id="h1" className="display display-1 max-w-[12ch] rtl:max-w-[11ch] ltr:max-w-[10.5ch]">{ar ? <>لا نملك شاحنة واحدة. <span className="text-carbon">نُدير كل ما يتحرك.</span></> : <>We don’t own a single truck. <span className="text-carbon">We run everything that moves.</span></>}</h1>
          <p className="lead mt-6 max-w-[34rem] font-medium !text-ink">{ar ? "دفّة تجمع طلبات متجرك، وتسندها لأقرب سائق بسيارته، وتتابع كل طرد حتى يصل ويعود لك ثمنه." : "Daffa collects your store’s orders, hands each one to the right driver with their own vehicle, and stays with it until it arrives and your cash comes back."}</p>
          <div className="pointer-events-auto mt-8 flex flex-wrap items-center gap-x-5 gap-y-4 max-md:mt-auto">
            <Link href="/sign-up" data-magnetic className="btn btn-primary text-lg"><span ref={helm} className="inline-block"><Mark className="size-6" /></span>{ar ? "اشحن أول طلب" : "Ship your first order"}</Link>
            <TrackField className="relative max-w-sm" />
          </div>
        </div>
        <span aria-hidden className="absolute bottom-24 start-[clamp(1.1rem,4vw,4rem)] hidden items-center gap-2 text-sm font-medium text-muted md:bottom-8 md:flex"><Icon name="down" className="size-4" />{ar ? "مرّر لتوصّل الطرد" : "Scroll to deliver the parcel"}</span>
      </div>
    </section>
  );
}
