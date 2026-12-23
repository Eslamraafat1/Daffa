"use client";
import { useEffect, useRef, type ReactNode } from "react";
/** Native <dialog>: focus trap, Esc and inert background come from the browser. */
export function Dialog({ onClose, label, className, children }: { onClose: () => void; label: string; className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); document.documentElement.style.overflow = "hidden"; window.dispatchEvent(new CustomEvent("daffa:lock", { detail: true })); return () => { document.documentElement.style.overflow = ""; window.dispatchEvent(new CustomEvent("daffa:lock", { detail: false })); }; }, []);
  return <dialog ref={ref} aria-label={label} data-lenis-prevent onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }} className={className}>{children}</dialog>;
}
