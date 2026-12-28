import { art, copy, frame, panel, type Card } from "../kit.ts";

/** The product on its color, beside or above the words. */
export default async function productLaunch(card: Card) {
  const { body, u } = card;
  const gap = 56 * u;
  const wide = card.shape === "wide";
  const share = wide ? 0.46 : card.shape === "square" ? 0.48 : 0.54;
  const stage = wide
    ? { x: body.x + body.width * (1 - share), y: body.y, width: body.width * share, height: body.height }
    : { ...body, height: body.height * share };
  const words = wide
    ? { ...body, width: body.width * (1 - share) - gap }
    : { ...body, y: body.y + stage.height + gap * 0.8, height: body.height - stage.height - gap * 0.8 };
  return frame(card, [
    panel(card, stage, { alignItems: "center", justifyContent: "center" }, await art(card, stage.width * 0.84, stage.height * 0.7)),
    await copy(card, words, { title: card.title, description: card.description, align: wide ? "center" : "flex-start" }),
  ]);
}
