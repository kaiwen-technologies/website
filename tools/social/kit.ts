/** Building blocks of the templates: the frame, text that fits its box, panels and pictures. */
import sharp from "sharp";
import { blades, markPath, markViewBox } from "../../src/config/mark.ts";
import { box, font, mark, tones, toSvg, type Node } from "../../src/lib/canvas.ts";
import { root } from "../../scripts/records.ts";
import type { Content } from "./resolve.ts";

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface Card extends Content {
  width: number;
  height: number;
  /** Design unit: 1 on a square post, larger on larger images. */
  u: number;
  shape: "wide" | "square" | "tall";
  colors: { background: string; text: string; muted: string; line: string; surface: string };
  /** The area between the top and bottom lines. */
  body: Rect;
  pad: number;
  /** Texts that did not fit even at the smallest size. */
  clipped: string[];
}

const palette = {
  light: { background: "#ffffff", text: "#0f0f0f", muted: "#5e5e5e", line: "#dedede", surface: "#f4f4f4" },
  dark: { background: "#000000", text: "#f2f2f2", muted: "#a3a3a3", line: "#383838", surface: "#161616" },
};

export function createCard(content: Content, width: number, height: number): Card {
  const u = Math.min(Math.sqrt(width * height), width * 1.15) / 1080;
  const ratio = width / height;
  const pad = Math.round(64 * u);
  // Story apps cover roughly the top 13% and the bottom 16%.
  const story = ratio < 0.65;
  const top = story ? Math.round(height * 0.13) : pad;
  const bottom = story ? Math.round(height * 0.16) : pad;
  const line = Math.round(46 * u);
  const gap = Math.round((ratio > 1.2 ? 34 : 48) * u);
  return {
    ...content,
    width,
    height,
    u,
    pad,
    shape: ratio > 1.2 ? "wide" : ratio > 0.9 ? "square" : "tall",
    colors: palette[content.theme],
    body: { x: pad, y: top + line + gap, width: width - 2 * pad, height: height - top - bottom - 2 * (line + gap) },
    clipped: [],
  };
}

export const place = (rect: Rect, style: Record<string, unknown>, children?: Parameters<typeof box>[1]) =>
  box({ position: "absolute", left: rect.x, top: rect.y, width: rect.width, height: rect.height, ...style }, children);

/** Two tight corners, two wide ones: the shape of one part of the mark. */
export const blade = (size: number, u: number) => {
  // Text may sit near a corner, so the wide corners stop growing at some point.
  const wide = Math.round(Math.min(size * 0.24, 130 * u));
  const tight = Math.round(wide * 0.12);
  return `${tight}px ${wide}px ${tight}px ${wide}px`;
};
export const panel = (card: Card, rect: Rect, style: Record<string, unknown> = {}, children?: Parameters<typeof box>[1]) =>
  place(
    rect,
    { background: card.tone.background, color: card.tone.ink, borderRadius: blade(Math.min(rect.width, rect.height), card.u), overflow: "hidden", ...style },
    children,
  );

const heightOf = async (node: Node, width: number) => Number((await toSvg(box({ width }, node), { width })).match(/height="([\d.]+)"/)![1]);
export const widthOf = async (text: string, style: Record<string, unknown>) =>
  Number((await toSvg(box({ whiteSpace: "nowrap", ...style }, text), { height: 400 })).match(/width="([\d.]+)"/)![1]);

/** A line that fills the width it gets, but is never taller than `max`. */
export async function wideLine(text: string, width: number, max: number, style: Record<string, unknown> = {}) {
  const base = { fontFamily: font.display, fontWeight: 600, letterSpacing: "-0.03em", ...style };
  const size = Math.min(max, (width / (await widthOf(text, { ...base, fontSize: 100 }))) * 98);
  return { size, node: box({ ...base, fontSize: size, lineHeight: 1, whiteSpace: "nowrap" }, text) };
}

export interface Copy {
  title: string;
  description?: string;
  /** Size of the title before it is fitted. */
  size?: number;
  color?: string;
  muted?: string;
  /** Extra blocks under the text. They are not scaled. */
  after?: Node[];
  align?: "flex-start" | "center" | "flex-end";
}
/** Title and description in the largest size that fits. Clipping is the last resort and is reported. */
export async function copy(card: Card, rect: Rect, { title, description, size = 92, color, muted, after = [], align = "flex-start" }: Copy): Promise<Node> {
  const { u } = card;
  const build = (scale: number, clamp?: { title: number; description: number }) =>
    box({ flexDirection: "column", width: rect.width }, [
      box(
        {
          display: "block",
          width: rect.width,
          fontFamily: font.display,
          fontWeight: 600,
          fontSize: size * u * scale,
          lineHeight: 1.06,
          letterSpacing: "-0.02em",
          wordBreak: "break-word",
          textWrap: "balance",
          ...(clamp && { lineClamp: clamp.title }),
        },
        title,
      ),
      description &&
        clamp?.description !== 0 &&
        box(
          {
            display: "block",
            width: rect.width,
            marginTop: 26 * u * Math.max(scale, 0.7),
            fontSize: 33 * u * Math.max(scale, 0.82),
            lineHeight: 1.42,
            color: muted ?? card.colors.muted,
            wordBreak: "break-word",
            ...(clamp && { lineClamp: clamp.description }),
          },
          description,
        ),
      ...after,
    ]);
  let content: Node | undefined;
  for (let scale = 1; scale >= 0.42 && !content; scale *= 0.92) {
    const attempt = build(scale);
    if ((await heightOf(attempt, rect.width)) <= rect.height) content = attempt;
  }
  if (!content) {
    card.clipped.push(title);
    const limits = [3, 2, 1, 0].flatMap((lines) => [
      { title: 3, description: lines },
      { title: 2, description: lines },
    ]);
    for (const limit of [...limits, { title: 1, description: 0 }]) {
      content = build(0.42, limit);
      if ((await heightOf(content, rect.width)) <= rect.height) break;
    }
  }
  return place(rect, { flexDirection: "column", justifyContent: align, color: color ?? card.colors.text }, content);
}

/** A picture file as pixels of the size it is shown at, embedded so that an SVG needs no other file. */
export async function picture(path: string, width: number, height: number, fit: "contain" | "cover" = "contain", position = "center"): Promise<Node> {
  const pixels = { width: Math.round(width), height: Math.round(height) };
  const data = await sharp(path, { density: 300 })
    .resize({ ...pixels, fit, position, background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();
  return { type: "img", props: { src: `data:image/png;base64,${data.toString("base64")}`, width: pixels.width, height: pixels.height } };
}
export const drawing = (svg: string, width: number, height: number, style: Record<string, unknown> = {}): Node => ({
  type: "img",
  props: { src: `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`, width, height, style },
});

const motifs: Record<string, (ink: string, deep: string) => string> = {
  // Two voices: the caller speaks, the model stops.
  "kaiwen-gateway": (ink, deep) =>
    [0.35, 0.6, 0.9, 0.5, 1, 0.7, 0.4, 0.8, 0.55, 0.95, 0.6, 0.3]
      .map(
        (height, index) =>
          `<rect x="${20 + index * 30.6}" y="${150 - height * 110}" width="15" height="${height * 220}" rx="7.5" fill="${index > 7 ? deep : ink}"/>`,
      )
      .join(""),
  // One weight in 32 bits, then in 8.
  "kaiwen-quantization": (ink, deep) =>
    Array.from(
      { length: 32 },
      (_, i) => `<rect x="${24 + (i % 8) * 45}" y="${22 + Math.floor(i / 8) * 42}" width="36" height="33" rx="6" fill="${ink}"/>`,
    ).join("") + Array.from({ length: 8 }, (_, i) => `<rect x="${24 + i * 45}" y="232" width="36" height="46" rx="6" fill="${deep}"/>`).join(""),
};
/** The picture that stands for a product: its own image, its mascot, its drawing, its logo, else the Kaiwen mark. */
export async function art(card: Card, width: number, height: number, ink = card.tone.ink): Promise<Node> {
  if (card.image) return picture(card.image, width, height);
  if (card.product === "kaiwen-agent") return picture(`${root}/src/assets/products/agent-team.webp`, width, height);
  const motif = card.product && motifs[card.product];
  // The renderer stretches a drawing to its box, so the box gets the drawing's own proportions.
  const fitted = (w: number, h: number, viewBox: string, content: string) => {
    const scale = Math.min(width / w, height / h);
    return drawing(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" width="${w * scale}" height="${h * scale}">${content}</svg>`,
      w * scale,
      h * scale,
    );
  };
  if (motif) return fitted(400, 300, "0 0 400 300", motif(ink, card.tone.deep));
  if (card.logo) return picture(card.logo, width, height);
  return fitted(617, 738, markViewBox, `<path d="${markPath}" fill="${ink}"/>`);
}

/** The mark drawn from its three blades, each with its own paint. */
export const threeBlades = (height: number, paint: Record<keyof typeof blades, string>) =>
  drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 629 750" width="${(height * 629) / 750}" height="${height}">${Object.entries(blades)
      .map(([name, d]) => `<path d="${d}" ${paint[name as keyof typeof blades]}/>`)
      .join("")}</svg>`,
    (height * 629) / 750,
    height,
  );

/** The command in a plain box, in one line. */
export async function commandBox(card: Card, command: string, width: number, colors = { background: card.colors.surface, text: card.colors.text }) {
  const { u } = card;
  const { node } = await wideLine(command, width - 56 * u, 30 * u, { fontFamily: font.mono, fontWeight: 500, letterSpacing: 0 });
  return box(
    {
      boxSizing: "border-box",
      width,
      height: 84 * u,
      marginTop: 34 * u,
      padding: `0 ${28 * u}px`,
      alignItems: "center",
      borderRadius: 10 * u,
      background: colors.background,
      color: colors.text,
    },
    node,
  );
}

/** A page that is all color. The dark version uses the deep shade. */
export function flood({ theme, toned, tone }: Pick<Content, "theme" | "toned" | "tone">) {
  if (theme === "light" || !toned) return { background: tone.background, text: tone.ink };
  // Graphite is dark already, so its second shade is light.
  return { background: tone.deep, text: tone.deep === tones.graphite.deep ? "#1a1a1a" : "#ffffff" };
}

/** Top and bottom lines are the same on every card. */
export async function frame(card: Card, children: Node[], options: { on?: { text: string; muted: string }; background?: string } = {}): Promise<Node> {
  const { u, pad, body, width } = card;
  const { text, muted } = options.on ?? card.colors;
  const line = Math.round(46 * u);
  const row = (y: number) => ({ x: pad, y, width: width - 2 * pad, height: line });
  const gap = Math.round((card.shape === "wide" ? 34 : 48) * u);
  const small = 27 * u;
  const name = card.name ?? card.label;
  const left = await wideLine(name, body.width * (card.name ? 0.6 : 0.9), 32 * u, { letterSpacing: "-0.01em" });
  const label = await wideLine(card.label, body.width * 0.32, small, { fontFamily: font.sans, fontWeight: 500, letterSpacing: 0 });
  const address = await wideLine(card.url, body.width - 390 * u, small, { fontFamily: font.sans, fontWeight: 400, letterSpacing: 0 });
  return box(
    {
      width: "100%",
      height: "100%",
      position: "relative",
      overflow: "hidden",
      background: options.background ?? card.colors.background,
      color: text,
      fontFamily: font.sans,
    },
    [
      ...children,
      place(row(body.y - gap - line), { alignItems: "center", justifyContent: "space-between" }, [
        box({ alignItems: "center" }, [
          card.toned &&
            !options.on &&
            box({
              width: 30 * u,
              height: 36 * u,
              marginRight: 16 * u,
              background: card.tone.background,
              borderRadius: `${4 * u}px ${13 * u}px ${4 * u}px ${13 * u}px`,
            }),
          left.node,
        ]),
        card.name && box({ color: muted }, label.node),
      ]),
      place(row(body.y + body.height + gap), { alignItems: "center", justifyContent: "space-between" }, [
        box({ alignItems: "center", flexShrink: 0, whiteSpace: "nowrap", fontFamily: font.display, fontWeight: 600, fontSize: 28 * u }, [
          mark(36 * u, text),
          box({ marginLeft: 14 * u }, "Kaiwen Technologies"),
        ]),
        box({ color: muted }, address.node),
      ]),
    ],
  );
}
