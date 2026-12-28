import { mark } from "../../../src/lib/canvas.ts";
import { copy, frame, picture, place, type Card } from "../kit.ts";

/** Words only, very large, with the mark cut off at the edge behind them. */
export default async function announcement(card: Card) {
  const { body, u, width, height, colors } = card;
  const wide = card.shape === "wide";
  const high = wide ? height * 1.25 : width * 1.05;
  const words = { ...body, width: body.width * (wide ? 0.82 : 1) };
  const behind = card.image
    ? place({ x: width * 0.62, y: 0, width: width * 0.38, height }, {}, await picture(card.image, width * 0.38, height, "cover"))
    : place(
        { x: wide ? width * 0.6 : width * 0.34, y: wide ? -height * 0.06 : body.y - 40 * u, width: high, height: high },
        {},
        mark(high, card.toned ? card.tone.background : colors.surface),
      );
  return frame(card, [
    behind,
    await copy(card, card.image || card.toned ? { ...words, width: body.width * (wide ? 0.56 : 1) } : words, {
      title: card.title,
      description: card.description,
      size: 128,
      align: "flex-end",
    }),
  ]);
}
