import Image from "next/image";
import images from "@/content/images.json";
export type ImageKey = keyof typeof images;
export function Picture({ name, l, className, sizes = "100vw", eager, alt }: { name: ImageKey; l: string; className?: string; sizes?: string; eager?: boolean; alt?: string }) {
  const m = images[name], dark = (images as Record<string, typeof m>)[`${name}-dark`], a = alt ?? (l === "en" ? m.en : m.ar), p = { sizes, placeholder: "blur" as const, quality: 60, ...(eager ? { loading: "eager" as const } : {}) };
  if (!dark) return <Image src={m.src} width={m.w} height={m.h} blurDataURL={m.blur} alt={a} className={className} {...p} />;
  return <><span className="contents dark:hidden"><Image src={m.src} width={m.w} height={m.h} blurDataURL={m.blur} alt={a} className={className} {...p} /></span><span className="hidden dark:contents"><Image src={dark.src} width={dark.w} height={dark.h} blurDataURL={dark.blur} alt={a} className={className} {...p} loading="lazy" /></span></>;
}
