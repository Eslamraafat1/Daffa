"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { brand, isSet } from "@/config/brand";
import { motionOn, loadGsap, whenIdle } from "@/lib/motion";
import { Icon } from "../ui/icons";
import { toast, Toasts } from "./toast";

/** Smooth scroll, magnetic buttons, cursor label and service worker. All wait for idle; none block reading. */
export function SiteRuntime() {
  const t = useTranslations("cookie"), [ask, setAsk] = useState(false);
  useEffect(() => { let seen = "1"; try { seen = localStorage.getItem("daffa-privacy") ?? ""; } catch { /* storage blocked */ } const id = seen ? 0 : setTimeout(() => setAsk(true), 6000); const open = () => setAsk(true); addEventListener("daffa:privacy", open); return () => { clearTimeout(id); removeEventListener("daffa:privacy", open); }; }, []);
  useEffect(() => { if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") navigator.serviceWorker.register("/sw.js").catch(() => undefined); }, []);
  useEffect(() => {
    let stop: (() => void) | undefined, dead = false;
    const start = () => whenIdle(async () => {
      if (dead || stop || !motionOn() || !matchMedia("(pointer:fine)").matches) return;
      const [{ default: Lenis }, { gsap, ScrollTrigger }] = await Promise.all([import("lenis"), loadGsap()]); if (dead || stop) return;
      const lenis = new Lenis({ lerp: 0.14, wheelMultiplier: 1, anchors: { offset: -80 } }), raf = (time: number) => lenis.raf(time * 1000);
      lenis.on("scroll", ScrollTrigger.update); gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
      const lock = (e: Event) => ((e as CustomEvent<boolean>).detail ? lenis.stop() : lenis.start()); addEventListener("daffa:lock", lock);
      const move = (e: PointerEvent) => { const el = (e.target as Element | null)?.closest?.<HTMLElement>("[data-magnetic]"); document.querySelectorAll<HTMLElement>("[data-magnetic][data-on]").forEach((x) => { if (x !== el) { delete x.dataset.on; gsap.to(x, { x: 0, y: 0, duration: 0.6, ease: "elastic.out(1,.45)", clearProps: "transform" }); } }); if (el) { const r = el.getBoundingClientRect(); el.dataset.on = ""; gsap.to(el, { x: (e.clientX - r.x - r.width / 2) * 0.22, y: (e.clientY - r.y - r.height / 2) * 0.32, duration: 0.3, overwrite: "auto" }); } };
      addEventListener("pointermove", move, { passive: true });
      stop = () => { lenis.destroy(); gsap.ticker.remove(raf); removeEventListener("daffa:lock", lock); removeEventListener("pointermove", move); };
    });
    let cancel = start(); const sync = () => { if (motionOn()) cancel = start(); else { stop?.(); stop = undefined; } }; addEventListener("daffa:motion", sync);
    return () => { dead = true; cancel(); stop?.(); removeEventListener("daffa:motion", sync); };
  }, []);
  const close = () => { try { localStorage.setItem("daffa-privacy", "1"); } catch { /* fine */ } setAsk(false); };
  return (
    <>
      <Cursor /><Toasts />
      {isSet(brand.contact.whatsapp) && <a href={`https://wa.me/${brand.contact.whatsapp}`} target="_blank" rel="noopener" aria-label="WhatsApp" className="no-print fixed bottom-20 end-4 z-40 grid size-14 place-items-center rounded-full bg-[#0B6B46] text-white shadow-lg"><Icon name="whatsapp" className="size-7" /></a>}
      {ask && <section aria-label={t("title")} className="no-print sheet fixed bottom-20 start-4 z-[60] max-w-[22rem] p-5 text-[.95rem] md:bottom-5 motion:animate-[stop-in_.4s_ease-out]"><p>{t("text")}</p><div className="mt-4 flex gap-2"><button type="button" onClick={close} className="btn btn-primary btn-sm">{t("ok")}</button><button type="button" className="btn btn-sm hover:bg-sunk" onClick={() => { try { ["daffa-motion", "daffa-sound", "theme"].forEach((k) => localStorage.removeItem(k)); } catch { /* fine */ } document.cookie = "NEXT_LOCALE=;path=/;max-age=0"; toast(t("cleared")); close(); }}>{t("clear")}</button></div></section>}
    </>
  );
}
/** Appears only over elements that declare what a drag or click does there. */
function Cursor() {
  useEffect(() => {
    if (!matchMedia("(pointer:fine)").matches) return;
    const el = document.createElement("div"); el.setAttribute("aria-hidden", "true"); el.className = "no-print"; el.style.cssText = "position:fixed;inset:0 auto auto 0;z-index:110;pointer-events:none;padding:.35rem .7rem;background:var(--ink);color:var(--bg);font-weight:600;font-size:.875rem;border-radius:3px;opacity:0;transition:opacity .15s"; document.body.append(el);
    const f = (e: PointerEvent) => { const c = (e.target as Element | null)?.closest?.<HTMLElement>("[data-cursor]"); if (c && motionOn()) { if (el.textContent !== c.dataset.cursor) el.textContent = c.dataset.cursor ?? ""; el.style.opacity = "1"; el.style.transform = `translate(${Math.min(e.clientX + 16, innerWidth - 140)}px,${e.clientY + 18}px)`; } else el.style.opacity = "0"; };
    addEventListener("pointermove", f, { passive: true }); return () => { removeEventListener("pointermove", f); el.remove(); };
  }, []); return null;
}
