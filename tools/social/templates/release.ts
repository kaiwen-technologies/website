import { box, font } from "../../../src/lib/canvas.ts";
import { copy, frame, panel, place, wideLine, type Card } from "../kit.ts";

/** The version number is the picture. */
export default async function release(card: Card) {
  const { body, u, tone } = card;
  const inner = 52 * u;
  const number = await wideLine(card.version ?? "", body.width - 2 * inner, body.height * (card.shape === "wide" ? 0.44 : 0.4), { letterSpacing: "-0.02em" });
  const foot = card.date ? 60 * u : 0;
  const words = {
    x: body.x + inner,
    y: body.y + inner,
    width: (body.width - 2 * inner) * (card.shape === "wide" ? 0.78 : 0.94),
    height: body.height - 2 * inner - number.size - foot - 24 * u,
  };
  return frame(card, [
    panel(card, body),
    await copy(card, words, {
      title: card.title,
      description: card.shape === "wide" ? undefined : card.description,
      size: card.shape === "wide" ? 58 : 72,
      color: tone.ink,
      muted: tone.ink,
    }),
    place(
      { x: body.x + inner, y: body.y + body.height - inner - number.size - foot, width: body.width - 2 * inner, height: number.size + foot },
      { flexDirection: "column", justifyContent: "flex-end", color: tone.ink },
      [number.node, card.date && box({ fontFamily: font.sans, fontWeight: 500, fontSize: 32 * u, marginTop: 20 * u, lineHeight: 1.2 }, card.date)],
    ),
  ]);
}
