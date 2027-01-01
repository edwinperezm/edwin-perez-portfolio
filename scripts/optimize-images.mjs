import { readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const imagesDir = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  "../public/images",
);

const files = (await readdir(imagesDir)).filter((f) =>
  /\.jpe?g$/i.test(f),
);

for (const file of files) {
  const input = path.join(imagesDir, file);
  const base = file.replace(/\.jpe?g$/i, "");
  const meta = await sharp(input).metadata();
  const originalWidth = meta.width ?? 1600;

  for (const width of [800, 1600]) {
    const target = Math.min(width, originalWidth);
    const output = path.join(imagesDir, `${base}-${width}.webp`);
    await sharp(input)
      .resize({ width: target, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(output);
    console.log(`${file} -> ${base}-${width}.webp (${target}w)`);
  }
}
