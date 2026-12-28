import { box, font } from "../../../src/lib/canvas.ts";
import { copy, flood, frame, place, wideLine, type Card } from "../kit.ts";

/** One number on a page that is all color. */
export default async function milestone(card: Card) {
  const { body, u, stats } = card;
  const wide = card.shape === "wide";
  const { background, text } = flood(card);
  const [main] = stats;
  const number = await wideLine(main!.value, body.width, body.height * (wide ? 0.42 : 0.4), { letterSpacing: "-0.05em" });
  const label = (wide ? 72 : 134) * u;
  const note = card.note ? 62 * u : 0;
  const words = { ...body, y: body.y + number.size + label + 34 * u, height: body.height - number.size - label - 34 * u - note };
  const source = card.note ? await wideLine(card.note, body.width, 25 * u, { fontFamily: font.sans, fontWeight: 400, letterSpacing: 0 }) : undefined;
  return frame(
    card,
    [
      place({ ...body, height: number.size + label }, { flexDirection: "column", color: text }, [
        number.node,
        box({ display: "block", width: body.width, marginTop: 18 * u, fontSize: (wide ? 42 : 46) * u, fontWeight: 500, lineHeight: 1.2 }, main!.label),
      ]),
      await copy(card, words, {
        title: card.title,
        description: wide ? undefined : card.description,
        size: wide ? 44 : 60,
        color: text,
        muted: text,
        align: "flex-end",
      }),
      ...(source ? [place({ ...body, y: body.y + body.height - 30 * u, height: 30 * u }, { alignItems: "center", color: text }, source.node)] : []),
    ],
    { on: { text, muted: text }, background },
  );
}
