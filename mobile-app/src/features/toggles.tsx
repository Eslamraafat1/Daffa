import { useState } from "react";
import { useI18n } from "@/lib/i18n";
import { needsRestart, prefs, setLang, type ThemePref } from "@/lib/prefs";
import { Pick } from "@/ui/form";
import { Confirm } from "@/ui/overlay";
import { Tap } from "@/ui/press";
import { T } from "@/ui/text";
import type { Locale } from "@/contract/brand";

/** Asks first when the change means starting the interface again. */
function useLangChange() {
  const [next, setNext] = useState<Locale | null>(null), to = (l: Locale) => { if (needsRestart(l)) setNext(l); else void setLang(l); };
  const sheet = <Confirm open={!!next} onClose={() => setNext(null)} title={next === "ar" ? "نُعيد فتح التطبيق بالعربية؟" : "Reopen the app in English?"} body={next === "ar" ? "يتغير اتجاه الشاشة، فيُعاد فتح التطبيق خلال ثانية. لن تفقد شيئًا محفوظًا." : "The layout changes direction, so the app reopens in a second. Nothing saved is lost."} yes={next === "ar" ? "افتحه بالعربية" : "Reopen in English"} no={next === "ar" ? "ليس الآن" : "Not now"} onYes={() => { if (next) void setLang(next); }} />;
  return { to, sheet };
}
export function LangToggle() { const { lang } = useI18n(), { to, sheet } = useLangChange(); return <><Tap onPress={() => to(lang === "ar" ? "en" : "ar")} accessibilityLabel={lang === "ar" ? "English" : "العربية"} style={{ minHeight: 44, minWidth: 44, justifyContent: "center" }}><T weight="bold">{lang === "ar" ? "English" : "العربية"}</T></Tap>{sheet}</>; }
export function LangPick() { const { lang, t } = useI18n(), { to, sheet } = useLangChange(); return <><Pick label={t("اللغة", "Language")} value={lang} onChange={to} options={[{ value: "ar", label: "العربية" }, { value: "en", label: "English" }]} />{sheet}</>; }
export function ThemePick() { const { t } = useI18n(), v = prefs.useValue((p) => p.theme); return <Pick<ThemePref> label={t("المظهر", "Appearance")} value={v} onChange={(theme) => prefs.set({ theme })} options={[{ value: "system", label: t("الجهاز", "System") }, { value: "light", label: t("نهار", "Light"), icon: "sun" }, { value: "dark", label: t("ليل", "Dark"), icon: "moon" }]} />; }
