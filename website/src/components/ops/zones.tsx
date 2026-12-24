"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { api, useAct, useApi } from "@/lib/api";
import { cn } from "@/lib/cn";
import { Btn, Confirm, Empty, Load, MapView, Mark, PageHead, Panel, Pick, toast, useFilters, useL, type LngLat, type MapArea, type MapMarker } from "../portal";
import { COUNTRIES, CountryTabs } from "./common";
import type { OpsCity, Zone } from "./types";

type Body = { cityId: string; nameAr: string; nameEn: string; tier: number; polygon: LngLat[]; active: boolean };
type Draft = Body & { id: string | null };
const cross = (a: LngLat, b: LngLat, c: LngLat) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
/** An outline that crosses itself has no clear inside, so it can't decide a price. */
export function crosses(p: LngLat[]): boolean {
  for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) { if (i === 0 && j === p.length - 1) continue; const a = p[i]!, b = p[i + 1]!, c = p[j]!, d = p[(j + 1) % p.length]!; if (cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0) return true; }
  return false;
}

export function Zones() {
  const { t } = useL(), [f, setF] = useFilters(["c", "city"] as const), q = useApi<{ zones: Zone[]; cities: OpsCity[] }>("/ops/zones"), c = COUNTRIES[f.c] ? f.c : "EG";
  return (
    <>
      <PageHead title={t({ ar: "مناطق التوصيل", en: "Delivery zones" })} lead={t({ ar: "المنطقة تحدد درجة السعر داخل المدينة. ما يقع خارج كل المناطق يُسعَّر كالدرجة الأولى.", en: "A zone sets the price tier inside a city. Anywhere outside every zone is priced as tier 1." })} />
      <div className="mb-5"><CountryTabs value={c} onChange={(x) => setF({ c: x, city: "" })} /></div>
      <Load q={q}>{(d) => { const cities = d.cities.filter((x) => x.countryCode === c), mine = (id: string) => d.zones.filter((z) => z.cityId === id), city = cities.find((x) => x.id === f.city) ?? [...cities].sort((a, b) => mine(b.id).length - mine(a.id).length)[0]; return city ? <Table key={city.id} city={city} cities={cities} zones={mine(city.id)} pick={(id) => setF({ c, city: id })} counts={(id) => mine(id).length} /> : <Empty title={t({ ar: "لا مدن في هذا البلد", en: "No cities here" })} />; }}</Load>
    </>
  );
}
function Table({ city, cities, zones, pick, counts }: { city: OpsCity; cities: OpsCity[]; zones: Zone[]; pick: (id: string) => void; counts: (id: string) => number }) {
  const { t, l } = useL(), [d, setD] = useState<Draft | null>(null), [sel, setSel] = useState<number | null>(null), [kill, setKill] = useState(false), [tried, setTried] = useState(false), name = (x: { nameAr: string; nameEn: string }) => (l === "en" ? x.nameEn : x.nameAr);
  const start = (z?: Zone) => { setTried(false); setSel(null); setD(z ? { id: z.id, cityId: z.cityId, nameAr: z.nameAr, nameEn: z.nameEn, tier: z.tier, polygon: z.polygon, active: z.active } : { id: null, cityId: city.id, nameAr: "", nameEn: "", tier: 2, polygon: [], active: true }); }, stop = () => { setD(null); setSel(null); };
  const save = useAct<Zone, Draft>(({ id, ...body }) => (id ? api("PUT", `/ops/zones/${id}`, { body }) : api("POST", "/ops/zones", { body })), { refresh: ["/ops/zones"], onDone: () => { stop(); toast(t({ ar: "حُفظت المنطقة", en: "Zone saved" })); } }), del = useAct<unknown, string>((id) => api("DELETE", `/ops/zones/${id}`), { refresh: ["/ops/zones"], onDone: () => { setKill(false); stop(); toast(t({ ar: "حُذفت المنطقة", en: "Zone deleted" })); } });
  const tap = (at: LngLat) => {
    const p: LngLat = [Math.round(at[0] * 1e6) / 1e6, Math.round(at[1] * 1e6) / 1e6];
    if (!d) return;
    if (sel !== null) return setD({ ...d, polygon: d.polygon.map((x, i) => (i === sel ? p : x)) });
    setD({ ...d, polygon: [...d.polygon, p] });
  };
  const mid = () => { if (!d || sel === null) return; const a = d.polygon[sel]!, b = d.polygon[(sel + 1) % d.polygon.length]!, p: LngLat = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; setD({ ...d, polygon: [...d.polygon.slice(0, sel + 1), p, ...d.polygon.slice(sel + 1)] }); setSel(sel + 1); };
  const drop = () => { if (!d) return; setD({ ...d, polygon: sel === null ? d.polygon.slice(0, -1) : d.polygon.filter((_, i) => i !== sel) }); setSel(null); };
  const keys = useRef({ drop, stop, on: !!d, sel, setSel }); useEffect(() => { keys.current = { drop, stop, on: !!d, sel, setSel }; });
  useEffect(() => { const on = (e: KeyboardEvent) => { const k = keys.current; if (!k.on || (e.target as HTMLElement).closest("input,select,textarea,dialog")) return; if (e.key === "Backspace" || e.key === "Delete") { e.preventDefault(); k.drop(); } else if (e.key === "Escape") { if (k.sel !== null) k.setSel(null); else k.stop(); } }; window.addEventListener("keydown", on); return () => window.removeEventListener("keydown", on); }, []);
  const areas = useMemo<MapArea[]>(() => [...zones.filter((z) => z.id !== d?.id).map((z): MapArea => ({ id: z.id, ring: z.polygon, label: name(z), tone: z.tier as MapArea["tone"] })), ...(d && d.polygon.length > 2 ? [{ id: "draft", ring: d.polygon, tone: 4 as const }] : [])], [zones, d, l]); // eslint-disable-line react-hooks/exhaustive-deps
  const markers = useMemo<MapMarker[]>(() => (d ? d.polygon.map((at, i) => ({ id: `p${i}`, at, role: i === sel ? "driver" as const : "daffa" as const, label: t({ ar: `النقطة ${i + 1}`, en: `Point ${i + 1}` }), tag: String(i + 1) })) : zones.length ? zones.flatMap((z) => { const n = z.polygon.length; return [{ id: z.id, at: [z.polygon.reduce((a, p) => a + p[0], 0) / n, z.polygon.reduce((a, p) => a + p[1], 0) / n] as LngLat, role: "daffa" as const, label: name(z), tag: name(z), dim: !z.active }]; }) : [{ id: "city", at: [city.lng, city.lat] as LngLat, role: "daffa" as const, label: name(city) }]), [d, sel, zones, city, l]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = useMemo(() => (d && d.polygon.length > 1 ? [{ id: "edge", path: d.polygon.length > 2 ? [...d.polygon, d.polygon[0]!] : d.polygon }] : []), [d]);
  const twisted = !!d && d.polygon.length > 3 && crosses(d.polygon), miss = d && { name: !d.nameAr.trim() || !d.nameEn.trim(), shape: d.polygon.length < 3 || twisted };
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_23rem]">
      <div className="min-w-0 bg-surface"><MapView label={t({ ar: "خريطة المناطق", en: "Zone map" })} areas={areas} markers={markers} lines={lines} center={[city.lng, city.lat]} zoom={11} fitKey={`${city.id}${zones.length}`} onPick={d ? tap : undefined} onArea={d ? undefined : (id) => { const z = zones.find((x) => x.id === id); if (z) start(z); }} onMarker={(id) => { if (!d) { const z = zones.find((x) => x.id === id); if (z) start(z); } else if (/^p\d+$/.test(id)) { const i = Number(id.slice(1)); setSel(i === sel ? null : i); } }} className="h-[24rem] rounded-t-sheet lg:h-[36rem]" />
        <p role="status" className="min-h-13 px-5 py-3 text-muted">{!d ? t({ ar: "اختر منطقة لتعديلها، أو ارسم منطقة جديدة.", en: "Choose a zone to edit it, or draw a new one." }) : sel !== null ? t({ ar: `حدّد المكان الجديد للنقطة ${sel + 1} على الخريطة.`, en: `Tap the map where point ${sel + 1} should go.` }) : d.polygon.length < 3 ? t({ ar: "انقر على الخريطة حول المنطقة، ركنًا بعد ركن. تكفي ثلاث نقاط للبداية.", en: "Tap around the area, corner by corner. Three points make a shape." }) : t({ ar: "تابع إضافة الأركان، أو اختر نقطة لتنقلها أو تحذفها.", en: "Keep adding corners, or choose a point to move or remove it." })}</p></div>
      <div className="min-w-0 space-y-6">
        {d ? <Panel title={d.id ? t({ ar: "تعديل المنطقة", en: "Edit zone" }) : t({ ar: "منطقة جديدة", en: "New zone" })} copy="carbon"><form noValidate className="space-y-4" onSubmit={(e) => { e.preventDefault(); setTried(true); if (!miss!.name && !miss!.shape) save.mutate({ ...d, nameAr: d.nameAr.trim(), nameEn: d.nameEn.trim() }); }}>
          <label className="block font-medium">{t({ ar: "الاسم بالعربية", en: "Arabic name" })}<input dir="rtl" className="field mt-1.5 font-normal" maxLength={80} aria-invalid={tried && !d.nameAr.trim()} value={d.nameAr} onChange={(e) => setD({ ...d, nameAr: e.target.value })} /></label>
          <label className="block font-medium">{t({ ar: "الاسم بالإنجليزية", en: "English name" })}<input dir="ltr" className="field mt-1.5 font-normal" maxLength={80} aria-invalid={tried && !d.nameEn.trim()} value={d.nameEn} onChange={(e) => setD({ ...d, nameEn: e.target.value })} /></label>
          {tried && miss!.name && <p role="alert" className="font-medium text-bad">{t({ ar: "اكتب الاسم باللغتين، فالتاجر يراه بلغته.", en: "Enter both names; merchants see their own language." })}</p>}
          <fieldset><legend className="mb-1.5 font-medium">{t({ ar: "درجة السعر", en: "Price tier" })}</legend><div className="grid grid-cols-4 border border-line">{[1, 2, 3, 4].map((n) => <label key={n} className="grid min-h-12 cursor-pointer place-items-center border-line not-last:border-e hover:bg-sunk has-checked:bg-ink has-checked:text-bg has-focus-visible:outline-3 has-focus-visible:outline-carbon"><input type="radio" name="tier" className="sr-only" checked={d.tier === n} onChange={() => setD({ ...d, tier: n })} /><span className="print text-[1.5rem]">{n}</span></label>)}</div><p className="mt-1.5 text-[.92rem] text-muted">{t({ ar: "كل درجة تزيد السعر بالنسبة المحددة في صفحة الأسعار.", en: "Each tier adds the percentage set on the pricing page." })}</p></fieldset>
          <label className="flex min-h-11 cursor-pointer items-center gap-3"><input type="checkbox" className="ck" checked={d.active} onChange={(e) => setD({ ...d, active: e.target.checked })} />{t({ ar: "مُفعّلة في التسعير", en: "Used in pricing" })}</label>
          <div className="border-t border-line pt-3"><div className="flex items-center justify-between gap-3"><span>{t({ ar: "النقاط", en: "Points" })} <bdi dir="ltr">{d.polygon.length}</bdi></span><span className="flex gap-1">{sel !== null && <Btn kind="quiet" icon="plus" onClick={mid}>{t({ ar: "نقطة بعدها", en: "Add after" })}</Btn>}<Btn kind="quiet" icon="trash" disabled={!d.polygon.length} onClick={drop}>{sel !== null ? t({ ar: "احذفها", en: "Remove" }) : t({ ar: "احذف الأخيرة", en: "Remove last" })}</Btn></span></div>{(twisted || (tried && miss!.shape)) && <p role="alert" className="mt-1 font-medium text-bad">{twisted ? t({ ar: "الحدود تتقاطع مع نفسها. انقل نقطة لتفصلها.", en: "The outline crosses itself. Move a point to untangle it." }) : t({ ar: "حدّد ثلاث نقاط على الأقل.", en: "Mark at least three points." })}</p>}</div>
          <div className="flex flex-wrap gap-2.5"><Btn type="submit" kind="primary" busy={save.isPending}>{t({ ar: "احفظ المنطقة", en: "Save zone" })}</Btn><Btn kind="quiet" onClick={stop}>{t({ ar: "تراجع", en: "Cancel" })}</Btn>{d.id && <Btn kind="quiet" className="ms-auto text-bad" onClick={() => setKill(true)}>{t({ ar: "احذفها", en: "Delete" })}</Btn>}</div>
        </form></Panel>
          : <Panel flush title={t({ ar: "المناطق", en: "Zones" })} side={<Btn kind="primary" icon="plus" onClick={() => start()}>{t({ ar: "ارسم منطقة", en: "Draw a zone" })}</Btn>}><div className="border-b border-line p-3"><Pick label={t({ ar: "المدينة", en: "City" })} value={city.id} onChange={(v) => v && pick(v)} options={cities.map((x) => ({ value: x.id, label: `${name(x)} (${counts(x.id)})` }))} /></div>{zones.length ? <ul>{[...zones].sort((a, b) => a.tier - b.tier).map((z) => <li key={z.id}><button type="button" onClick={() => start(z)} className="flex min-h-14 w-full items-center gap-4 border-b border-line px-5 py-2 text-start -outline-offset-2 hover:bg-sunk"><span className={cn("print grid size-9 place-items-center border-[1.5px] border-ink text-[1.4rem]", !z.active && "border-dashed text-muted")}>{z.tier}</span><span className="min-w-0 flex-1 truncate font-medium">{name(z)}</span>{!z.active && <Mark tone="idle">{t({ ar: "متوقفة", en: "Off" })}</Mark>}</button></li>)}</ul> : <Empty compact icon="zone" title={t({ ar: "لا مناطق في هذه المدينة", en: "No zones in this city" })} body={t({ ar: "كل عنوان فيها يُسعَّر الآن كالدرجة الأولى.", en: "Every address here is priced as tier 1 for now." })} />}</Panel>}
      </div>
      <Confirm open={kill} onClose={() => setKill(false)} onYes={() => d?.id && del.mutate(d.id)} busy={del.isPending} bad title={t({ ar: "حذف المنطقة؟", en: "Delete this zone?" })} body={t({ ar: "العناوين داخلها ستُسعَّر كالدرجة الأولى في الشحنات الجديدة.", en: "Addresses inside it will be priced as tier 1 on new orders." })} yes={t({ ar: "احذف المنطقة", en: "Delete zone" })} />
    </div>
  );
}
