import { box, font, tones } from "../../../src/lib/canvas.ts";
import { commandBox, copy, frame, place, threeBlades, type Card } from "../kit.ts";

/** The whole mark in the colors of three products: many parts, one project. */
export default async function openSource(card: Card) {
  const { body, u, colors } = card;
  const wide = card.shape === "wide";
  const high = wide ? body.height * 0.94 : body.height * (card.shape === "square" ? 0.4 : 0.44);
  const across = (high * 629) / 750;
  const words = wide ? { ...body, width: body.width - across - 72 * u } : { ...body, y: body.y + high + 44 * u, height: body.height - high - 44 * u };
  const fill = (color: string) => `fill="${color}"`;
  const paint = card.toned
    ? { stem: fill(card.tone.background), upper: fill(colors.text), lower: fill(colors.line) }
    : { stem: fill(tones.blue.background), upper: fill(tones.purple.background), lower: fill(tones.green.background) };
  const after = [
    card.repository &&
      box(
        { marginTop: 28 * u, fontFamily: font.sans, fontWeight: 500, fontSize: 27 * u, lineHeight: 1.35, flexWrap: "wrap" },
        [card.repository, card.facts.length > 0 && `, ${card.facts.join(", ")}`].filter(Boolean).join(""),
      ),
    card.command && (await commandBox(card, card.command, words.width)),
  ].filter((node) => typeof node === "object");
  return frame(card, [
    place(
      { x: wide ? body.x + body.width - across : body.x, y: wide ? body.y + (body.height - high) / 2 : body.y, width: across, height: high },
      {},
      threeBlades(high, paint),
    ),
    await copy(card, words, {
      title: card.title,
      description: wide && card.command ? undefined : card.description,
      after,
      size: 80,
      align: wide ? "center" : "flex-start",
    }),
  ]);
}
