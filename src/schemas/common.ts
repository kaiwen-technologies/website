import { z } from "astro/zod";

/** Every visitor-facing string is written in both languages. */
export const localized = z.object({ en: z.string().min(1), tr: z.string().min(1) }).strict();

export const httpsUrl = z.url().refine((value) => value.startsWith("https://"), "Must be an https:// URL");

export const slug = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Must be lowercase kebab-case");

export const regexSource = z.string().refine((value) => {
  try {
    new RegExp(value);
    return true;
  } catch {
    return false;
  }
}, "Must be a valid regular expression");

export type Localized = z.infer<typeof localized>;
