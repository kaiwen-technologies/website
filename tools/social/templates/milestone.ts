import { box } from "../../../src/lib/canvas.ts";
import { copy, frame, place, wideLine, type Card } from "../kit.ts";

/** One number on a page that is all color. The dark version uses the deep shade. */
export default async function milestone(card: Card) {
  const { body, u, tone, stats } = card;
  const wide = card.shape === "wide";
  const dark = card.theme === "dark" && card.toned;
  const background = dark ? tone.deep : tone.background;
  // Graphite is dark already and has a light second shade.
  const text = dark ? (tone.background === "#2a2b2e" ? "#1a1a1a" : "#ffffff") : tone.ink;
  const [main] = stats;
  const number = await wideLine(main!.value, body.width, body.height * (wide ? 0.42 : 0.4), { letterSpacing: "-0.05em" });
  const label = (wide ? 72 : 134) * u;
  const note = card.note ? 62 * u : 0;
  const words = { ...body, y: body.y + number.size + label + 34 * u, height: body.height - number.size - label - 34 * u - note };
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
      ...(card.note
        ? [place({ ...body, y: body.y + body.height - 30 * u, height: 30 * u }, { alignItems: "center", fontSize: 25 * u, color: text }, card.note)]
        : []),
    ],
    { on: { text, muted: text }, background },
  );
}
