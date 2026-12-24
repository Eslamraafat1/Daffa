"use client";
import { Icon } from "../ui/icons";
export function PrintBar({ title, hint, label }: { title: string; hint?: string; label: string }) { return <div className="no-print sticky top-0 z-10 flex flex-wrap items-center gap-4 bg-[#11153A] px-5 py-3 text-white"><div className="min-w-0 flex-1"><h1 className="font-semibold">{title}</h1>{hint && <p className="text-[.93rem] text-[#D9DDFF]">{hint}</p>}</div><button type="button" onClick={() => window.print()} className="btn btn-sm bg-white text-[#11153A]"><Icon name="print" />{label}</button></div>; }
