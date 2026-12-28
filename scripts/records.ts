import { readdir, readFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { catalogProblems } from "../src/lib/catalog.ts";
import { plainProductSchema } from "../src/schemas/product.ts";
import { researchSchema } from "../src/schemas/research.ts";

export const root = join(import.meta.dirname, "..");
export const snapshotPath = join(root, "src/data/generated/snapshot.json");

async function readRecords(folder: string) {
  const directory = join(root, "src/content", folder);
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
