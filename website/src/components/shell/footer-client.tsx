"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { motionOn, setMotion } from "@/lib/motion";
import { soundOn, setSound } from "@/lib/sound";
import { toast } from "./toast";
import { useLocaleSwitch, useThemeSwitch } from "./header";
export function Newsletter() {
  const t = useTranslations("news"), l = useLocale(), [busy, setBusy] = useState(false);
  return <form className="mt-5 flex max-w-md gap-2" onSubmit={async (e) => { e.preventDefault(); const f = e.currentTarget, d = new FormData(f); setBusy(true); const r = await fetch("/api/v1/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: d.get("email"), website: d.get("website"), locale: l }) }).catch(() => null); setBusy(false); if (r?.ok) { f.reset(); toast(t("done")); } else toast(t("error"), true); }}>
    <input name="email" type="email" required autoComplete="email" dir="ltr" className="field rtl:text-right" placeholder={t("placeholder")} aria-label={t("placeholder")} /><input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -z-10 size-0 opacity-0" /><button disabled={busy} className="btn btn-primary">{t("go")}</button></form>;
}
export function FooterControls() {
  const t = useTranslations(), theme = useThemeSwitch(), swap = useLocaleSwitch(), [m, setM] = useState(true), [s, setS] = useState(false);
  useEffect(() => { const f = () => { setM(motionOn()); setS(soundOn()); }; f(); addEventListener("daffa:motion", f); return () => removeEventListener("daffa:motion", f); }, []);
  const b = "min-h-11 underline-offset-4 hover:underline";
  return <span className="ms-auto flex flex-wrap gap-x-5"><button type="button" className={b} onClick={swap}>{t("nav.language")}</button><button type="button" className={b} onClick={theme}>{t("nav.theme")}</button><button type="button" className={b} aria-pressed={m} onClick={() => setMotion(!m)}>{m ? t("nav.motionOff") : t("nav.motionOn")}</button><button type="button" className={b} aria-pressed={s} onClick={() => { setSound(!s); setS(!s); }}>{s ? t("nav.soundOff") : t("nav.soundOn")}</button><button type="button" className={b} onClick={() => dispatchEvent(new Event("daffa:privacy"))}>{t("cookie.title")}</button></span>;
}
