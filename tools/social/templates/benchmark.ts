import { box, font } from "../../../src/lib/canvas.ts";
import { copy, frame, place, wideLine, widthOf, type Card } from "../kit.ts";

/** Bars that start at zero and share one scale. The tone marks the subject; the value is always written out. */
export default async function benchmark(card: Card) {
  const { body, u, colors, bars } = card;
  const wide = card.shape === "wide";
  const gap = 56 * u;
  const note = card.note ? 52 * u : 0;
  const words = wide
    ? { ...body, width: body.width * 0.36, height: body.height - note }
    : { ...body, height: body.height * (card.shape === "square" ? 0.34 : 0.32) };
  const chart = wide
    ? { x: body.x + words.width + gap, y: body.y, width: body.width - words.width - gap, height: body.height - note }
    : { ...body, y: body.y + words.height + gap * 0.6, height: body.height - words.height - gap * 0.6 - note };
  const slot = chart.height / bars.length;
  const text = Math.min(27 * u, slot * 0.3);
  const thick = Math.min(40 * u, slot * 0.4);
  const top = Math.max(...bars.map(({ value }) => value)) || 1;
  const number = { fontFamily: font.display, fontWeight: 600, fontSize: Math.min(text * 1.35, thick) };
  const room = chart.width - 24 * u - Math.max(...(await Promise.all(bars.map(({ display }) => widthOf(display, number)))));
  const source = card.note ? await wideLine(card.note, body.width, 24 * u, { fontFamily: font.sans, fontWeight: 400, letterSpacing: 0 }) : undefined;
  return frame(card, [
    await copy(card, words, { title: card.title, description: card.description, size: wide ? 62 : 74 }),
    place(
      chart,
      { flexDirection: "column", justifyContent: "space-between" },
      bars.map(({ label, value, display, highlight }) =>
        box({ flexDirection: "column", width: chart.width }, [
          box(
            { fontSize: text, fontWeight: highlight ? 600 : 400, color: highlight ? colors.text : colors.muted, lineHeight: 1.25, marginBottom: text * 0.3 },
            label,
          ),
          box({ alignItems: "center", height: thick }, [
            box({
              width: Math.max(4 * u, (value / top) * room),
              height: thick,
              background: highlight ? card.tone.background : colors.line,
              borderRadius: `${thick * 0.1}px ${thick * 0.42}px ${thick * 0.1}px ${thick * 0.42}px`,
            }),
            box(
              {
                marginLeft: 16 * u,
                ...number,
                whiteSpace: "nowrap",
                color: highlight ? colors.text : colors.muted,
              },
              display,
            ),
          ]),
        ]),
      ),
    ),
    ...(source ? [place({ ...body, y: body.y + body.height - 34 * u, height: 34 * u }, { alignItems: "center", color: colors.muted }, source.node)] : []),
  ]);
}
