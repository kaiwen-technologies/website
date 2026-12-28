import type { Node } from "../../../src/lib/canvas.ts";
import type { Card } from "../kit.ts";
import type { TemplateName } from "../schema.ts";
import announcement from "./announcement.ts";
import benchmark from "./benchmark.ts";
import comingSoon from "./coming-soon.ts";
import feature from "./feature.ts";
import milestone from "./milestone.ts";
import openSource from "./open-source.ts";
import productLaunch from "./product-launch.ts";
import release from "./release.ts";
import research from "./research.ts";
import showcase from "./showcase.ts";

export type Template = (card: Card) => Promise<Node>;
export const templates: Record<TemplateName, Template> = {
  "product-launch": productLaunch,
  release,
  feature,
  benchmark,
  research,
  milestone,
  "open-source": openSource,
  announcement,
  "coming-soon": comingSoon,
  showcase,
};
