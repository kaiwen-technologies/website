import { z } from "astro/zod";
import { locales } from "../../src/config/site.ts";
import { tones, type ToneName } from "../../src/lib/canvas.ts";
import { httpsUrl, slug } from "../../src/schemas/common.ts";
import { formats, platforms, type FormatName, type PlatformName } from "./formats.ts";

export const templateNames = [
  "product-launch",
  "release",
  "feature",
  "benchmark",
  "research",
  "milestone",
  "open-source",
  "announcement",
  "coming-soon",
  "showcase",
] as const;
export type TemplateName = (typeof templateNames)[number];

const names = <Name extends string>(record: Record<Name, unknown>) => Object.keys(record) as [Name, ...Name[]];

/** One string for a card in one language, or one string per language. */
const text = (max: number) => {
  const line = z.string().trim().min(1).max(max);
  return z.union([line, z.object({ en: line.optional(), tr: line.optional() }).strict()]);
};
export type Text = z.infer<ReturnType<typeof text>>;
const localFile = z
  .string()
  .regex(/\.(png|jpe?g|webp|svg)$/i, "Must be a PNG, JPEG, WebP or SVG file")
  .refine((path) => !/^[a-z]{2,}:/i.test(path), "Must be a file on this computer, not an address");

export const cardSchema = z
  .object({
    /** Editor help only. */
    $schema: z.string().optional(),
    /** Folder and file name of the result. */
    name: slug,
    template: z.enum(templateNames),
    /** A product `id` from src/content/products. Fills in name, color, logo, texts, version and address. */
    product: slug.optional(),
    /** A research `id` from src/content/research. */
    research: slug.optional(),
    title: text(110).optional(),
    subtitle: text(80).optional(),
    description: text(280).optional(),
    label: text(40).optional(),
    /** Must be a published version when `product` is set. */
    version: z.string().trim().min(1).max(24).optional(),
    date: z.iso.date().optional(),
    stats: z
      .array(z.object({ value: text(14), label: text(48) }).strict())
      .min(1)
      .max(4)
      .optional(),
    /** A number the site already verifies. */
    metric: z.enum(["github-stars", "huggingface-downloads"]).optional(),
    benchmark: z
      .object({
        unit: z.string().max(12).default(""),
        lowerIsBetter: z.boolean().default(false),
        items: z
          .array(z.object({ label: text(36), value: z.number().nonnegative(), highlight: z.boolean().default(false) }).strict())
          .min(2)
          .max(6),
      })
      .strict()
      .optional(),
    /** Where hand-written numbers come from. Printed on the card. */
    source: text(90).optional(),
    command: z.string().trim().min(1).max(90).optional(),
    screenshot: localFile.optional(),
    image: localFile.optional(),
    url: httpsUrl.optional(),
    tone: z.enum(names<ToneName>(tones)).optional(),
    locales: z.array(z.enum(locales)).min(1).default(["en"]),
    themes: z
      .array(z.enum(["light", "dark"]))
      .min(1)
      .default(["light"]),
    formats: z
      .array(
        z.union([
          z.enum(names<FormatName>(formats)),
          z.object({ name: slug, width: z.number().int().min(480).max(4096), height: z.number().int().min(480).max(4096) }).strict(),
        ]),
      )
      .min(1)
      .optional(),
    platforms: z
      .array(z.enum(names<PlatformName>(platforms)))
      .min(1)
      .optional(),
    output: z
      .array(z.enum(["png", "svg"]))
      .min(1)
      .default(["png"]),
  })
  .strict()
  .superRefine((card, context) => {
    const issue = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message });
    const visit = (value: unknown, path: string) => {
      if (typeof value !== "object" || value === null) return;
      for (const locale of card.locales) if (!(locale in value)) issue(path, `Has no "${locale}" text`);
    };
    for (const key of ["title", "subtitle", "description", "label", "source"] as const) {
      const value = card[key];
      visit(value, key);
      if (typeof value === "string" && card.locales.length > 1) issue(key, 'Write { "en": …, "tr": … } for a card in two languages');
    }
    card.stats?.forEach(({ value, label }) => [value, label].forEach((item) => visit(item, "stats")));
    card.benchmark?.items.forEach(({ label }) => visit(label, "benchmark"));

    if (card.product && card.research) issue("research", "Use either product or research");
    if ((card.stats || card.benchmark) && !card.source) issue("source", "Numbers need a source");
    if (card.template === "benchmark" && !card.benchmark && !card.research) issue("benchmark", "Needs benchmark values, or a research id with measurements");
    if (card.template === "milestone" && !card.metric && !card.stats) issue("metric", "Needs a metric, or stats with a source");
    if (card.template === "milestone" && (card.stats?.length ?? 0) + (card.metric ? 1 : 0) > 1) issue("stats", "This template shows one number");
    if (card.template === "release" && !card.product && !card.version) issue("version", "Needs a product or a version");
    if (card.metric === "github-stars" && !card.product) issue("product", "GitHub stars need a product");
    if (card.metric === "huggingface-downloads" && !card.research) issue("research", "Hugging Face downloads need a research id");
    if (card.template === "showcase" && !card.product && !card.screenshot) issue("screenshot", "Needs a screenshot, or a product that has one");
    if (!card.title && !card.product && !card.research) issue("title", "Needs a title, a product or a research id");
    for (const format of card.formats ?? []) {
      if (typeof format === "string") continue;
      const ratio = format.width / format.height;
      if (ratio > 2.2 || ratio < 0.5) issue("formats", "Width and height may differ by a factor of about two");
    }
  });

export type CardConfig = z.infer<typeof cardSchema>;
/** A file holds one card or a list of cards. */
export const fileSchema = z.union([z.array(cardSchema).min(1), cardSchema.transform((card) => [card])]);
