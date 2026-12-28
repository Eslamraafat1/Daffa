/** next/image asks here for each size. The files are made by scripts/image-sizes.mjs. */
export default function imageLoader({ src, width }: { src: string; width: number }) {
  const m = /^\/images\/([\w-]+)\.webp$/.exec(src); return m ? `/images/sized/${m[1]}-${width}.webp` : src;
}
