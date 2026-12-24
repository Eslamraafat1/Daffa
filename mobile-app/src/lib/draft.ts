import type { Service, VehicleType } from "@/contract";
import { createStore } from "./store";
export type Draft = { pickupAddressId: string | null; recipientName: string; recipientPhone: string; cityId: string | null; addressLine: string; landmark: string; nationalAddress: string; at: [number, number] | null; contents: string; weight: string; cod: string; service: Service; vehicle: VehicleType; notes: string };
const EMPTY: Draft = { pickupAddressId: null, recipientName: "", recipientPhone: "", cityId: null, addressLine: "", landmark: "", nationalAddress: "", at: null, contents: "", weight: "1", cod: "", service: "same_day", vehicle: "car", notes: "" };
/** The waybill being written. It survives a phone call, a dead battery or a closed app. */
export const draft = createStore<Draft>(EMPTY, "daffa.draft");
/** A new form keeps the sender, because most shops ship from one place. */
export const clearDraft = (keepSender = false) => draft.set(keepSender ? { ...EMPTY, pickupAddressId: draft.get().pickupAddressId, cityId: draft.get().cityId } : EMPTY);
