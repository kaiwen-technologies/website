import { mark } from "../../../src/lib/canvas.ts";
import { copy, flood, frame, panel, picture, place, type Card } from "../kit.ts";

/** Words only, very large, with the mark cut off at the edge behind them. With a tone the whole page takes the color. */
export default async function announcement(card: Card) {
  const { body, u, width, height, colors } = card;
  const wide = card.shape === "wide";
  const text = { title: card.title, description: card.description, size: 128, align: "flex-end" as const };
  if (card.image) {
    const stage = wide ? { ...body, x: body.x + body.width * 0.6, width: body.width * 0.4 } : { ...body, height: body.height * 0.46 };
    const words = wide
      ? { ...body, width: body.width * 0.6 - 56 * u }
      : { ...body, y: body.y + stage.height + 44 * u, height: body.height - stage.height - 44 * u };
    return frame(card, [panel(card, stage, {}, await picture(card.image, stage.width, stage.height, "cover")), await copy(card, words, text)]);
  }
  const high = wide ? height * 1.25 : width * 1.05;
  const on = card.toned ? flood(card) : undefined;
  return frame(
    card,
    [
      place(
        { x: wide ? width * 0.6 : width * 0.34, y: wide ? -height * 0.06 : body.y - 40 * u, width: high, height: high },
        { opacity: on ? 0.09 : 1 },
        mark(high, on?.text ?? colors.surface),
      ),
      await copy(card, { ...body, width: body.width * (wide ? 0.82 : 1) }, { ...text, ...(on && { color: on.text, muted: on.text }) }),
    ],
    on && { on: { text: on.text, muted: on.text }, background: on.background },
  );
}
