/** Rebuilds the raster icons in public/ from the vector mark. Run after the logo changes. */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { markPath } from "../src/config/mark.ts";
import { root } from "./records.ts";

/** `padding` is the free space around the mark as a share of the canvas. */
const tile = (size: number, padding: number, background: string, color: string) => {
  const height = size * (1 - 2 * padding);
  const scale = height / 738;
  const x = (size - 617 * scale) / 2;
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="100%" height="100%" fill="${background}"/><path transform="translate(${x} ${size * padding}) scale(${scale})" fill="${color}" d="${markPath}"/></svg>`,
  );
};
const png = (size: number, padding: number) =>
  sharp(tile(size, padding, "#fff", "#000"))
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();

await writeFile(join(root, "public/apple-touch-icon.png"), await png(180, 0.2));
await writeFile(join(root, "public/logo.png"), await png(512, 0.18));

// An .ico file is a six byte header, one sixteen byte entry and the PNG itself.
const icon = await png(32, 0.06);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(1, 4);
header.writeUInt8(32, 6);
header.writeUInt8(32, 7);
header.writeUInt16LE(1, 10);
header.writeUInt16LE(32, 12);
header.writeUInt32LE(icon.length, 14);
header.writeUInt32LE(22, 18);
await writeFile(join(root, "public/favicon.ico"), Buffer.concat([header, icon]));
