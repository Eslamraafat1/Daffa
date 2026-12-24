import { createStore } from "./store";
/** Parcels followed on this phone, newest first. Codes only; nothing about the person. */
export const seen = createStore<{ codes: string[] }>({ codes: [] }, "daffa.tracked");
export const sawCode = (code: string) => { if (seen.get().codes[0] !== code) seen.set({ codes: [code, ...seen.get().codes.filter((c) => c !== code)].slice(0, 5) }); };
