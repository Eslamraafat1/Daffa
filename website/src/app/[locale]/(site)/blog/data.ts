import type { Post } from "@/content/blog";
export const day = (d: string, l: string) => new Intl.DateTimeFormat(l === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T12:00:00Z`));
export const mins = (p: Post, l: string) => (l === "ar" ? `${p.readingMinutes} ${p.readingMinutes < 11 ? "دقائق" : "دقيقة"} قراءة` : `${p.readingMinutes} min read`);
