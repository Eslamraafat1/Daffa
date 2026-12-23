import { brand } from "@/config/brand";
import { cn } from "@/lib/cn";
/** A ship's helm whose spokes are one folded route line. Holds at 16px because it is only a ring, six grips and one fold. */
export function Mark({ className, spin, title }: { className?: string; spin?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true} fill="none">
      <g className={cn("origin-center", spin && "motion:animate-[spin-helm_2.4s_cubic-bezier(.7,0,.2,1)_infinite]")} style={{ transformBox: "fill-box" }}>
        <circle cx="24" cy="24" r="14.5" stroke="currentColor" strokeWidth="5.5" />
        {[0, 60, 120, 180, 240, 300].map((a) => <rect key={a} x="21.25" y="1" width="5.5" height="8" rx="1" fill="currentColor" transform={`rotate(${a} 24 24)`} />)}
      </g>
      <path d="M14 28.5 20.5 19l6.5 10L34 19.5" stroke="currentColor" strokeWidth="4.6" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
export function Logo({ locale, className }: { locale: string; className?: string }) {
  return <span className={cn("inline-flex items-center gap-2.5 text-ink", className)}><Mark className="size-8 text-carbon" /><span className={cn("font-display text-[1.55rem] font-extrabold leading-none", locale === "ar" ? "pb-1.5" : "tracking-[-.05em]")}>{locale === "ar" ? brand.name.ar : brand.name.en}</span></span>;
}
export function Loader({ label, className }: { label: string; className?: string }) { return <span role="status" className={cn("inline-flex items-center gap-3 text-muted", className)}><Mark spin className="size-7 text-carbon" /><span>{label}</span></span>; }
