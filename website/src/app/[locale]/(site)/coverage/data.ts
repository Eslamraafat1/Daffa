import { COUNTRY_CONTENT } from "@/content/countries";
import { COUNTRIES } from "@/server/seed/data";
export const COV = COUNTRY_CONTENT.map((c) => { const s = COUNTRIES.find((x) => x.code === c.code)!; return { slug: c.slug, ar: s.ar, en: s.en, cities: s.cities.map(([id, ar, en, lat, lng]) => ({ id, ar, en, at: [lng, lat] as [number, number] })) }; });
