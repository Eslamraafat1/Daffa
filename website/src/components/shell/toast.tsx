"use client";
import { useEffect, useState } from "react";
export const toast = (msg: string, bad = false) => window.dispatchEvent(new CustomEvent("daffa:toast", { detail: { msg, bad } }));
export function Toasts() {
  const [list, set] = useState<{ id: number; msg: string; bad: boolean }[]>([]);
  useEffect(() => { let n = 0; const f = (e: Event) => { const d = (e as CustomEvent<{ msg: string; bad: boolean }>).detail, id = ++n; set((x) => [...x.slice(-2), { ...d, id }]); setTimeout(() => set((x) => x.filter((y) => y.id !== id)), 5000); }; addEventListener("daffa:toast", f); return () => removeEventListener("daffa:toast", f); }, []);
  return <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-5 z-[120] flex flex-col items-center gap-2">{list.map((t) => <div key={t.id} className={`perf-t pointer-events-auto max-w-md px-5 pb-3 pt-5 font-medium motion:animate-[stop-in_.3s_ease-out] ${t.bad ? "bg-bad text-surface" : "bg-ink text-bg"}`}>{t.msg}</div>)}</div>;
}
