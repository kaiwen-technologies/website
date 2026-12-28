import { copy, frame, place, threeBlades, type Card } from "../kit.ts";

/** The mark with one part in place and two still to come. */
export default async function comingSoon(card: Card) {
  const { body, u, colors } = card;
  const wide = card.shape === "wide";
  const high = wide ? body.height * 0.96 : body.height * (card.shape === "square" ? 0.5 : 0.54);
  const across = (high * 629) / 750;
  const open = `fill="none" stroke="${colors.muted}" stroke-width="3" stroke-dasharray="4 12" stroke-linecap="round"`;
  const words = wide
    ? { ...body, x: body.x + across + 72 * u, width: body.width - across - 72 * u }
    : { ...body, y: body.y + high + 48 * u, height: body.height - high - 48 * u };
  return frame(card, [
    place(
      { ...body, y: wide ? body.y + (body.height - high) / 2 : body.y, width: across, height: high },
      {},
      threeBlades(high, { stem: `fill="${card.tone.background}"`, upper: open, lower: open }),
    ),
    await copy(card, words, { title: card.title, description: card.description, align: wide ? "center" : "flex-start" }),
  ]);
}
