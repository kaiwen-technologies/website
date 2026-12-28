/**
 * Shared drawing kit for images made without a browser: fonts, brand colors, the mark and the PNG step.
 * The automatic page images (og.ts) and the social card tool (tools/social) both build on it.
 */
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import satori from "satori";
import sharp from "sharp";
import { markPath, markViewBox } from "../config/mark.ts";

export interface Tone {
  background: string;
  ink: string;
  deep: string;
}

/** Product tones as sRGB, because the renderer does not read OKLCH. Keep in step with tokens.css; a unit test compares them. */
export const tones = {
  blue: { background: "#0069e8", ink: "#ffffff", deep: "#00348f" },
  green: { background: "#56dc85", ink: "#001c0b", deep: "#05773b" },
  purple: { background: "#e1c4f3", ink: "#2d0d3d", deep: "#9b45c7" },
  orange: { background: "#fea668", ink: "#331202", deep: "#bd4d00" },
  graphite: { background: "#2a2b2e", ink: "#f5f5f5", deep: "#f3ae58" },
  silver: { background: "#dbdee6", ink: "#191a1f", deep: "#1364ce" },
  yellow: { background: "#f6d56b", ink: "#211a03", deep: "#905d00" },
} satisfies Record<string, Tone>;
export type ToneName = keyof typeof tones;

const require = createRequire(import.meta.url);
type Weight = 400 | 500 | 600;
const families = [
  { name: "Display", package: "funnel-display", weights: [500, 600] },
  { name: "Sans", package: "funnel-sans", weights: [400, 500, 600] },
  { name: "Mono", package: "jetbrains-mono", weights: [500] },
] as const;
let fonts: Promise<{ name: string; data: Buffer; weight: Weight; style: "normal" }[]> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all(
    families.flatMap((family) =>
      // Turkish letters such as ğ, ş and ı are in the extended file.
      (["latin", "latin-ext"] as const).flatMap((subset) =>
        family.weights.map(async (weight) => ({
          name: `${family.name} ${subset}`,
          data: await readFile(require.resolve(`@fontsource/${family.package}/files/${family.package}-${subset}-${weight}-normal.woff`)),
          weight,
          style: "normal" as const,
        })),
      ),
    ),
  ));
const stack = (name: string) => `${name} latin, ${name} latin-ext`;
export const font = { display: stack("Display"), sans: stack("Sans"), mono: stack("Mono") };

export interface Node {
  type: string;
  props: Record<string, unknown>;
}
type Child = Node | string | false | null | undefined;
export const box = (style: Record<string, unknown>, children?: Child | Child[]): Node => ({
  type: "div",
  props: { style: { display: "flex", ...style }, children: Array.isArray(children) ? children.filter(Boolean) : children },
});
export const mark = (height: number, fill: string): Node => ({
  type: "svg",
  props: { viewBox: markViewBox, height, width: (height * 617) / 738, children: { type: "path", props: { d: markPath, fill } } },
});

/** Text becomes outlines, so the result looks the same everywhere. Without a height the drawing is as tall as its content. */
export const toSvg = async (tree: Node, size: { width: number; height?: number } | { height: number }) =>
  satori(tree as never, { ...size, fonts: await loadFonts() } as never);
export const toPng = async (svg: string, options: { palette?: boolean } = {}): Promise<Uint8Array<ArrayBuffer>> =>
  new Uint8Array(
    await sharp(Buffer.from(svg), { unlimited: true })
      .png({ compressionLevel: 9, ...options })
      .toBuffer(),
  );
