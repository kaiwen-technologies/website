import { box } from "../../../src/lib/canvas.ts";
import { copy, frame, place, wideLine, type Card } from "../kit.ts";

/** Set like the first page of a paper: a large question, then the findings under thin lines. */
export default async function research(card: Card) {
  const { body, u, colors, stats } = card;
  const wide = card.shape === "wide";
  const columns = card.shape !== "tall";
  const row = 122 * u;
  const lines = stats.length > 2 ? 3 : 2;
  const table = stats.length === 0 ? 0 : columns ? (100 + 35 * lines) * u : row * stats.length;
  const note = card.note ? (wide ? 62 : 92) * u : 0;
  const words = { ...body, width: body.width * (wide ? 0.94 : 1), height: body.height - table - note - 36 * u };
  const cell = columns ? (body.width - 40 * u * (stats.length - 1)) / Math.max(1, stats.length) : body.width;
  const numbers = await Promise.all(stats.map(({ value }) => wideLine(value, columns ? cell : body.width * 0.46, (columns ? 66 : 62) * u)));
  return frame(
    card,
    [
      await copy(card, words, { title: card.title, description: card.description, size: 100 }),
      place(
        { ...body, y: body.y + body.height - table - note, height: table },
        columns ? { justifyContent: "space-between" } : { flexDirection: "column" },
        stats.map(({ label }, index) =>
          box(
            columns
              ? { flexDirection: "column", width: cell, borderTop: `${2 * u}px solid ${colors.text}`, paddingTop: 20 * u }
              : { width: cell, height: row, borderTop: `${2 * u}px solid ${colors.text}`, alignItems: "center", justifyContent: "space-between" },
            [
              numbers[index]!.node,
              box(
                {
                  display: "block",
                  lineClamp: lines,
                  fontSize: 26 * u,
                  lineHeight: 1.3,
                  color: colors.muted,
                  ...(columns ? { marginTop: 12 * u } : { width: cell * 0.48, textAlign: "right" }),
                },
                label,
              ),
            ],
          ),
        ),
      ),
      ...(card.note
        ? [
            place(
              { ...body, y: body.y + body.height - note + 14 * u, height: note - 14 * u },
              { alignItems: "flex-end" },
              box({ display: "block", width: body.width, lineClamp: 2, fontSize: (wide ? 20 : 22) * u, lineHeight: 1.35, color: colors.muted }, card.note),
            ),
          ]
        : []),
    ],
    { background: colors.surface },
  );
}
