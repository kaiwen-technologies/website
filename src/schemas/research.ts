import { z } from "astro/zod";
import { httpsUrl, localized, slug } from "./common.ts";

export const researchSchema = z
  .object({
    id: slug,
    slug,
    name: z.string().min(1),
    kind: z.enum(["model", "dataset", "report"]),
    visibility: z.enum(["published", "hidden"]),
    order: z.number().int(),
    huggingface: z
      .object({ type: z.enum(["model", "dataset"]), id: z.string().regex(/^[\w.-]+\/[\w.-]+$/) })
      .strict()
      .optional(),
    released: z.iso.date(),
    version: z.string().optional(),
    languages: z.array(z.string()).default([]),
    license: z.object({ name: z.string(), url: httpsUrl }).strict(),
    attribution: localized,
    links: z.array(z.object({ label: localized, url: httpsUrl }).strict()).default([]),
    title: localized,
    summary: localized,
    sections: z.array(z.object({ title: localized, body: localized, code: z.string().optional() }).strict()).default([]),
    /** Numbers copied from the published model card. The page links to that card as their source. */
    measurements: z
      .object({
        source: httpsUrl,
        method: localized,
        rows: z
          .array(
            z
              .object({
                name: z.string(),
                sizeGiB: z.number().positive(),
                perplexityIncrease: z.number(),
                tokensPerSecond: z.number().positive(),
                calibrated: z.boolean(),
              })
              .strict(),
          )
          .min(1),
        highlight: z.string(),
      })
      .strict()
      .optional(),
    limits: z.array(localized).default([]),
  })
  .strict();

export type ResearchRecord = z.infer<typeof researchSchema>;
