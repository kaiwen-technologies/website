import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { announcementSchema } from "./schemas/announcement.ts";
import { slug } from "./schemas/common.ts";
import { productSchema } from "./schemas/product.ts";
import { researchSchema } from "./schemas/research.ts";

/** Astro would use a `slug` field as the id. The file name is the id here, and the catalog check relies on it. */
const generateId = ({ entry }: { entry: string }) => entry.replace(/\.\w+$/, "");

const products = defineCollection({
  loader: glob({ base: "./src/content/products", pattern: "*.json", generateId }),
  schema: ({ image }) => productSchema(image),
});

const research = defineCollection({
  loader: glob({ base: "./src/content/research", pattern: "*.json", generateId }),
  schema: researchSchema,
});

const announcements = defineCollection({
  // The browser tests build the site with sample entries from another folder.
  loader: glob({ base: process.env.ANNOUNCEMENTS_DIR ?? "./src/content/announcements", pattern: "*.json", generateId }),
  schema: ({ image }) => announcementSchema(image),
});

/** Files live in `journal/<locale>/<slug>.md`. The same slug in both folders links the translations. */
const journal = defineCollection({
  loader: glob({ base: "./src/content/journal", pattern: "{en,tr}/*.{md,mdx}", generateId }),
  schema: z
    .object({
      title: z.string().min(1).max(110),
      description: z.string().min(1).max(200),
      published: z.coerce.date(),
      updated: z.coerce.date().optional(),
      draft: z.boolean().default(false),
      products: z.array(slug).default([]),
    })
    .strict(),
});

export const collections = { products, research, announcements, journal };
