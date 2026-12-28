import { blades, type BladeName } from "./shapes.ts";
import { art, commandBox, copy, drawing, frame, place, type Card } from "../kit.ts";

const shapes: Record<string, BladeName> = { "kaiwen-agent": "stem", "kaiwen-gateway": "lower" };

/** One blade of the mark, larger than the page, with the product inside it. */
export default async function feature(card: Card) {
  const { body, u, width, pad } = card;
  const wide = card.shape === "wide";
  const shape = blades[shapes[card.product ?? ""] ?? "upper"];
  const high = wide ? body.height * 1.02 : body.height * (card.shape === "square" ? 0.5 : 0.54);
  const scale = Math.min(high / shape.height, (wide ? body.width * 0.44 : body.width) / shape.width);
  const size = { width: shape.width * scale, height: shape.height * scale };
  const at = wide
    ? { x: width - pad - size.width, y: body.y + (body.height - size.height) / 2, ...size }
    : { x: body.x + body.width - size.width, y: body.y + body.height - size.height, ...size };
  const side = Math.min(size.width, size.height) * 0.5;
  const words = wide ? { ...body, width: at.x - body.x - 56 * u } : { ...body, height: body.height - size.height - 40 * u };
  const after = card.command ? [await commandBox(card, card.command, words.width)] : [];
  return frame(card, [
    place(
      at,
      {},
      drawing(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${shape.box}" width="${size.width}" height="${size.height}"><path d="${shape.path}" fill="${card.tone.background}"/></svg>`,
        size.width,
        size.height,
      ),
    ),
    place(at, { alignItems: "center", justifyContent: "center" }, await art(card, side, side)),
    await copy(card, words, { title: card.title, description: card.description, after, align: wide ? "center" : "flex-start" }),
  ]);
}
