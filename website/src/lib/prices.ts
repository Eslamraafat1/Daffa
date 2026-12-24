import type { CountryCode } from "@/config/brand";
import { formatMoney } from "@/contract/money";
import type { Quote, Service, VehicleType } from "@/contract/schemas";
import { priceOrder } from "@/engines/pricing";
import { COUNTRIES, ruleFor } from "@/server/seed/data";
/** Worked examples on static pages: the real engine on the starting rules. Live prices always come from the API. */
export const example = (code: CountryCode, service: Exclude<Service, never>, vehicle: VehicleType, km: number, kg: number, codMinor = 0, zoneTier = 1): Quote => { const c = COUNTRIES.find((x) => x.code === code)!; return priceOrder({ ...ruleFor(c.u, service as Parameters<typeof ruleFor>[1], vehicle), country: code, service, vehicle, currency: c.currency, taxBps: c.tax, minMarginBps: 1500 } as Parameters<typeof priceOrder>[0], { distanceM: km * 1000, weightG: kg * 1000, zoneTier, codMinor }); };
export const cash = (q: Quote, minor: number, l: string) => formatMoney(minor, q.currency, l === "en" ? "en" : "ar");
export { COUNTRIES };
