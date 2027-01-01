export function imageSources(src: string) {
  const base = src.replace(/\.jpe?g$/i, "");
  return {
    src: `${base}-800.webp`,
    srcSet: `${base}-800.webp 800w, ${base}-1600.webp 1600w`,
    fallback: src,
  };
}
