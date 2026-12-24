import type { Block } from "@/content/help";
import { pick } from "@/lib/cn";
/** Renders help and legal blocks. Unfilled company facts stand out instead of hiding. */
const Gaps = ({ t }: { t: string }) => <>{t.split(/(\[(?:يُستكمل|To be completed):[^\]]*\])/).map((x, i) => (i % 2 ? <mark key={i} className="bg-yellow px-1 text-[#11153A]">{x}</mark> : x))}</>;
function Items({ b, l }: { b: Extract<Block, { items: unknown }>; l: string }) {
  const x = b.items[l === "en" ? "en" : "ar"];
  if (b.type === "steps") return <ol className="!list-none !ps-0">{x.map((t, k) => <li key={k} className="flex gap-4 border-b border-dashed border-line py-3.5"><b className="print grid size-8 shrink-0 place-items-center bg-ink text-xl text-bg">{k + 1}</b><span><Gaps t={t} /></span></li>)}</ol>;
  return <ul className="list-disc ps-6">{x.map((t, k) => <li key={k} className="py-1"><Gaps t={t} /></li>)}</ul>;
}
export function Prose({ body, l }: { body: Block[]; l: string }) {
  return <>{body.map((b, i) => "items" in b ? <Items key={i} b={b} l={l} /> : b.type === "p" ? <p key={i}><Gaps t={pick(l, b.text)} /></p> : b.type === "h" ? <h3 key={i}>{pick(l, b.text)}</h3> : b.type === "note" ? <p key={i} className="border-s-4 border-carbon bg-surface px-5 py-4 font-medium"><Gaps t={pick(l, b.text)} /></p> : null)}</>;
}
