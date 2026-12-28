import type { ProductRecord } from "../../src/schemas/product.ts";
import { plainProductSchema } from "../../src/schemas/product.ts";
import type { Release } from "../../src/schemas/snapshot.ts";

const text = { en: "Text", tr: "Metin" };

export const product = (id: string, changes: Record<string, unknown> = {}): ProductRecord =>
  plainProductSchema.parse({
    id,
    slug: id,
    name: id,
    visibility: "published",
    order: 1,
    category: "desktop",
    tone: "blue",
    platforms: ["windows"],
    repository: { owner: "kaiwen-technologies", name: id },
    tagline: text,
    summary: text,
    ...changes,
  });

export const release = (id: number, files: string[], changes: Partial<Release> = {}): Release => ({
  id,
  tag: `v${id}`,
  name: `v${id}`,
  prerelease: false,
  publishedAt: `2026-01-${String(id).padStart(2, "0")}T00:00:00Z`,
  url: `https://github.com/o/r/releases/tag/v${id}`,
  notes: "",
  assets: files.map((name) => ({ name, size: 1, url: `https://github.com/o/r/releases/download/v${id}/${name}`, sha256: null })),
  ...changes,
});
