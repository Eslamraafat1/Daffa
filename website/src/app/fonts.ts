import { Alexandria, Handjet, IBM_Plex_Sans, IBM_Plex_Sans_Arabic } from "next/font/google";
export const alexandria = Alexandria({ subsets: ["arabic", "latin"], variable: "--font-alexandria", display: "swap" });
export const plexAr = IBM_Plex_Sans_Arabic({ subsets: ["arabic"], weight: ["400", "600"], variable: "--font-plex-ar", display: "swap", preload: false });
export const plex = IBM_Plex_Sans({ subsets: ["latin"], variable: "--font-plex", display: "swap", preload: false });
export const handjet = Handjet({ subsets: ["arabic", "latin"], variable: "--font-handjet", display: "swap", preload: false });
export const fontVars = [alexandria, plexAr, plex, handjet].map((f) => f.variable).join(" ");
