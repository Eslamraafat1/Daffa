"use client";
import dynamic from "next/dynamic";
/** The map library is large, so it loads only on pages that show a map. */
export const MapView = dynamic(() => import("./map").then((m) => m.MapView), { ssr: false, loading: () => <div className="ruled absolute inset-0 bg-sunk" /> });
