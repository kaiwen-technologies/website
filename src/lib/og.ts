import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import satori from "satori";
import sharp from "sharp";
import { markPath, markViewBox } from "../config/mark.ts";
import { site } from "../config/site.ts";

/** Panel and mark colors as sRGB, because the image renderer does not read OKLCH. Keep in step with tokens.css. */
export const socialTones: Record<string, { background: string; ink: string }> = {
  default: { background: "#000000", ink: "#ffffff" },
  blue: { background: "#1254d1", ink: "#ffffff" },
  green: { background: "#66d98e", ink: "#04190c" },
  purple: { background: "#dcc6f5", ink: "#24123c" },
  orange: { background: "#fbaf7b", ink: "#2c1106" },
  graphite: { background: "#292a2e", ink: "#f5f5f5" },
  silver: { background: "#dcdee4", ink: "#17181c" },
};

const require = createRequire(import.meta.url);
const font = (file: string) => readFile(require.resolve(`@fontsource/funnel-display/files/${file}`));
let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 600; style: "normal" }[]> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all(
    // Turkish letters such as ğ, ş and ı are in the extended file.
    (["latin", "latin-ext"] as const).flatMap((subset) =>
      ([500, 600] as const).map(async (weight) => ({
        name: `Funnel ${subset}`,
        data: await font(`funnel-display-${subset}-${weight}-normal.woff`),
        weight,
        style: "normal" as const,
      })),
    ),
  ));

const box = (style: Record<string, unknown>, children?: unknown) => ({ type: "div", props: { style: { display: "flex", ...style }, children } });

/** 1200 by 630 PNG. Long titles get a smaller size and at most four lines. */
export async function renderSocialImage({
  title,
  subtitle,
  tone = "default",
}: {
  title: string;
  subtitle?: string;
  tone?: string;
}): Promise<Uint8Array<ArrayBuffer>> {
  const { background, ink } = socialTones[tone] ?? socialTones.default!;
  const size = title.length > 90 ? 52 : title.length > 56 ? 62 : 76;
  const mark = (height: number) => ({
    type: "svg",
    props: { viewBox: markViewBox, height, width: (height * 617) / 738, children: { type: "path", props: { d: markPath, fill: ink } } },
  });
  const tree = box(
    {
      width: "100%",
      height: "100%",
      boxSizing: "border-box",
      padding: 72,
      background,
      color: ink,
      fontFamily: "Funnel latin, Funnel latin-ext",
      justifyContent: "space-between",
    },
    [
      box({ flexDirection: "column", justifyContent: "space-between", width: 700 }, [
        box({ fontSize: 30, fontWeight: 500 }, subtitle ?? site.name),
        box({ fontSize: size, fontWeight: 600, lineHeight: 1.08, letterSpacing: "-0.02em", display: "block", lineClamp: 4, wordBreak: "break-word" }, title),
        box({ fontSize: 28, fontWeight: 500 }, "kaiwen.com.tr"),
      ]),
      box({ alignItems: "center" }, mark(400)),
    ],
  );
  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: await loadFonts() });
  return new Uint8Array(await sharp(Buffer.from(svg)).png({ compressionLevel: 9, palette: true }).toBuffer());
}
