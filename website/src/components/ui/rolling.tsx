const AR = "٠١٢٣٤٥٦٧٨٩", EN = "0123456789";
/** Digits roll to their new value; everything else is plain text, so Arabic words stay joined. */
export function Rolling({ text }: { text: string }) {
  const parts = text.split(/([0-9٠-٩]+(?:[.,٫٬][0-9٠-٩]+)*)/);
  return <span aria-hidden>{parts.map((p, k) => k % 2 === 0 ? <span key={k} className="text-[.38em]">{p}</span> : <span key={k} dir="ltr" className="inline-flex tabular-nums [unicode-bidi:isolate]">{[...p].map((c, i, all) => { const set = AR.includes(c) ? AR : EN, d = set.indexOf(c); return d < 0 ? <span key={`s${all.length - i}`} className="flex h-[1.24em] items-center leading-none">{c}</span> : <span key={all.length - i} className="relative inline-block h-[1.24em] overflow-hidden"><span className="invisible">{set[8]}</span><span className="absolute inset-x-0 top-0 flex flex-col items-center transition-transform duration-700 ease-[cubic-bezier(.2,.8,.2,1)]" style={{ transform: `translateY(${-d * 10}%)` }}>{[...set].map((x) => <span key={x} className="flex h-[1.24em] items-center leading-none">{x}</span>)}</span></span>; })}</span>)}</span>;
}
