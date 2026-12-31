import { readdir, readFile } from "node:fs/promises";
import { basename, join, resolve } from "node:path";
import { announcementProblems } from "../src/lib/announcements.ts";
import { catalogProblems, isPublished } from "../src/lib/catalog.ts";
import { plainAnnouncementSchema } from "../src/schemas/announcement.ts";
import { plainProductSchema } from "../src/schemas/product.ts";
import { researchSchema } from "../src/schemas/research.ts";

export const root = join(import.meta.dirname, "..");
export const snapshotPath = join(root, "src/data/generated/snapshot.json");

async function readRecords(folder: string) {
  const directory = resolve(root, "src/content", folder);
  const files = (await readdir(directory)).filter((file) => file.endsWith(".json")).sort();
  return Promise.all(
    files.map(async (file) => ({ file: basename(file, ".json"), json: JSON.parse(await readFile(join(directory, file), "utf8")) as unknown })),
  );
}

/** Reads and validates the authored records without Astro. */
export async function loadRecords() {
  const products = (await readRecords("products")).map(({ file, json }) => ({ file, data: plainProductSchema.parse(json) }));
  const problems = catalogProblems(products);
  if (problems.length > 0) throw new Error(`Invalid catalog:\n${problems.join("\n")}`);
  const research = (await readRecords("research")).map(({ json }) => researchSchema.parse(json));
  return { products: products.map(({ data }) => data), research };
}

/** Reads and validates the announcements without Astro. */
export async function loadAnnouncements() {
  const { products } = await loadRecords();
  const folder = process.env.ANNOUNCEMENTS_DIR ? resolve(process.env.ANNOUNCEMENTS_DIR) : "announcements";
  const entries = (await readRecords(folder)).map(({ file, json }) => ({ file, data: plainAnnouncementSchema.parse(json) }));
  const problems = announcementProblems(
    entries,
    products.filter(isPublished).map(({ id }) => id),
  );
  if (problems.length > 0) throw new Error(`Invalid announcements:\n${problems.join("\n")}`);
  return entries.map(({ data }) => data);
}
