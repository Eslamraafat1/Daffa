import { MD_PATHS, markdown } from "@/lib/markdown";
import { abs } from "@/lib/seo";
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => (["ar", "en"] as const).flatMap((l) => MD_PATHS.map((p) => ({ path: [l, ...`${p}.md`.split("/")] })));
export async function GET(_: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const [l, ...r] = (await params).path, p = r.join("/").replace(/\.md$/, ""), k = l === "en" ? "en" : "ar", t = await markdown(k, p);
  return t ? new Response(t, { headers: { "content-type": "text/markdown; charset=utf-8", "x-robots-tag": "noindex", link: `<${abs(`/${k}${p === "home" ? "" : `/${p}`}`)}>; rel="canonical"` } }) : new Response("Not found", { status: 404 });
}
