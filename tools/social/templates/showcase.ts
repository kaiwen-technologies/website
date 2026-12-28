import { box } from "../../../src/lib/canvas.ts";
import { copy, frame, panel, picture, place, type Card } from "../kit.ts";

/** The screenshot gets most of the image and runs off the right and bottom edge of the panel. */
export default async function showcase(card: Card) {
  const { body, u, width } = card;
  const wide = card.shape === "wide";
  const caption = body.height * (wide ? 0.24 : card.shape === "square" ? 0.26 : 0.28);
  const stage = { x: body.x, y: body.y + caption + 24 * u, width: width - body.x, height: body.height - caption - 24 * u };
  const inset = 44 * u;
  const shot = { width: Math.round(stage.width - inset), height: Math.round(stage.height - inset) };
  return frame(card, [
    await copy(
      card,
      { ...body, height: caption },
      { title: card.title, description: wide ? undefined : card.description, size: wide ? 66 : 70, align: "center" },
    ),
    panel(card, stage, { borderTopRightRadius: 0, borderBottomRightRadius: 0 }),
    place(
      { x: stage.x + inset, y: stage.y + inset, ...shot },
      { overflow: "hidden", borderTopLeftRadius: 12 * u, boxShadow: `0 ${4 * u}px ${30 * u}px rgba(0,0,0,0.22)` },
      box({}, await picture(card.screenshot!, shot.width, shot.height, "cover", "left top")),
    ),
  ]);
}
