import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { z } from "astro/zod";
import { root } from "../../scripts/records.ts";
import { formats, platforms } from "./formats.ts";
import { writeGallery } from "./gallery.ts";
import { generate } from "./render.ts";
import { loadCatalog, type Catalog } from "./resolve.ts";
import { cardSchema, fileSchema, templateNames, type CardConfig } from "./schema.ts";

const usage = `Makes social media images from a JSON file.

  pnpm social:generate                     ask for the content, then make the images
  pnpm social:generate <file.json> ...     make every card in the files
  pnpm social:generate --list              show templates, products, formats and platforms
  pnpm social:generate --schema            rewrite tools/social/card.schema.json
  pnpm social:gallery                      make all examples and the preview page

  --out <folder>   where to write, "social-output" by default
  --check          only check the files

Fields and examples: docs/social-cards.md`;

const schemaPath = join(import.meta.dirname, "card.schema.json");
export const jsonSchema = () => `${JSON.stringify(z.toJSONSchema(cardSchema, { io: "input", unrepresentable: "any" }), null, 2)}\n`;

async function readConfigs(path: string): Promise<CardConfig[]> {
  const json: unknown = JSON.parse(await readFile(path, "utf8"));
  // Check one card at a time, so a message names the field instead of the whole union.
  const list = Array.isArray(json) ? json : [json];
  const problems = list.flatMap((item, index) => {
    const result = cardSchema.safeParse(item);
    return result.success ? [] : result.error.issues.map((issue) => `card ${index + 1}, ${issue.path.join(".") || "whole card"}: ${issue.message}`);
  });
  if (problems.length > 0) throw new Error(`${path}\n  ${problems.join("\n  ")}`);
  return fileSchema.parse(json);
}

async function list({ products, research }: Catalog) {
  const published = <T extends { visibility: string }>(items: T[]) => items.filter(({ visibility }) => visibility === "published");
  console.log(`Templates  ${templateNames.join(", ")}
Products   ${published(products)
    .map(({ id }) => id)
    .join(", ")}
Research   ${published(research)
    .map(({ id }) => id)
    .join(", ")}
Formats    ${Object.entries(formats)
    .map(([name, { width, height }]) => `${name} ${width}x${height}`)
    .join(", ")}
Platforms  ${Object.entries(platforms)
    .map(([name, items]) => `${name} (${items.join(", ")})`)
    .join(", ")}`);
}

async function ask(catalog: Catalog): Promise<CardConfig> {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const text = async (question: string, fallback = "") => (await terminal.question(`${question}${fallback ? ` [${fallback}]` : ""}: `)).trim() || fallback;
  const several = async (question: string, options: readonly string[], fallback: string) => {
    for (;;) {
      const answer = (await text(`${question} (${options.join(", ")})`, fallback)).split(/[\s,]+/).filter(Boolean);
      const unknown = answer.filter((item) => !options.includes(item));
      if (unknown.length === 0) return answer;
      console.log(`Not known: ${unknown.join(", ")}`);
    }
  };
  try {
    for (;;) {
      const [template] = await several("Template", templateNames, "release");
      const ids = catalog.products.filter(({ visibility }) => visibility === "published").map(({ id }) => id);
      const topics = catalog.research.filter(({ visibility }) => visibility === "published").map(({ id }) => id);
      const [subject] = await several("Product or research, empty for none", [...ids, ...topics], "");
      const locales = await several("Languages", ["en", "tr"], "en tr");
      const localized = async (label: string) => {
        const entries: [string, string][] = [];
        for (const locale of locales) {
          const answer = await text(`${label}, ${locale}, empty for the default`);
          if (answer) entries.push([locale, answer]);
        }
        return entries.length > 0 ? Object.fromEntries(entries) : undefined;
      };
      const draft = {
        template,
        ...(subject && (ids.includes(subject) ? { product: subject } : { research: subject })),
        title: await localized("Title"),
        description: await localized("Description"),
        ...(template === "benchmark" || template === "milestone" ? await numbers(text, template) : {}),
        ...(template === "showcase" && { screenshot: (await text("Screenshot file, empty for the one in the catalog")) || undefined }),
        locales,
        themes: await several("Themes", ["light", "dark"], "light"),
        platforms: await several("Platforms", Object.keys(platforms), "x linkedin instagram"),
        name: await text("Name of the folder", [subject, template].filter(Boolean).join("-")),
      };
      const result = cardSchema.safeParse(draft);
      if (result.success) return result.data;
      console.log(`\nThis does not work yet:\n  ${result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("\n  ")}\n`);
    }
  } finally {
    terminal.close();
  }
}

async function numbers(text: (question: string, fallback?: string) => Promise<string>, template: string) {
  if (template === "milestone") {
    const metric = await text("Verified number: github-stars or huggingface-downloads, empty to write your own");
    if (metric) return { metric };
    const stats = [{ value: await text("Number"), label: await text("What it counts") }];
    return { stats, source: await text("Source of the number") };
  }
  const answer = await text('Values as "label=12.5; label=8", empty for the measurements of the research');
  if (!answer) return {};
  const items = answer.split(";").map((part) => {
    const at = part.lastIndexOf("=");
    return { label: part.slice(0, at).trim(), value: Number(part.slice(at + 1)) };
  });
  return { benchmark: { items, unit: await text("Unit") }, source: await text("Source of the numbers") };
}

async function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      out: { type: "string", default: join(root, "social-output") },
      check: { type: "boolean", default: false },
      list: { type: "boolean", default: false },
      schema: { type: "boolean", default: false },
      gallery: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
    },
  });
  if (values.help) return console.log(usage);
  if (values.schema) return writeFile(schemaPath, jsonSchema());
  const catalog = await loadCatalog();
  if (values.list) return list(catalog);
  const out = resolve(values.out);
  const show = (path: string) => relative(process.cwd(), path).replaceAll("\\", "/");

  let configs: CardConfig[];
  if (values.gallery) {
    configs = (await readConfigs(join(import.meta.dirname, "examples/gallery.json"))).map((config) => ({
      ...config,
      locales: ["en", "tr"],
      themes: ["light", "dark"],
      formats: ["og", "landscape", "square", "portrait", "story"],
    }));
  } else if (positionals.length > 0) {
    configs = (await Promise.all(positionals.map(readConfigs))).flat();
  } else if (process.stdin.isTTY) {
    const config = await ask(catalog);
    const path = join(out, config.name, `${config.name}.json`);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, `${JSON.stringify(config, null, 2)}\n`);
    console.log(`Saved ${show(path)}`);
    configs = [config];
  } else throw new Error(`Give a JSON file.\n\n${usage}`);

  const names = configs.map(({ name }) => name);
  const repeated = names.find((name, index) => names.indexOf(name) !== index);
  if (repeated) throw new Error(`Two cards are called "${repeated}"`);
  if (values.check) return console.log(`${configs.length} cards are valid`);

  const outputs = await generate(configs, { catalog, out });
  if (values.gallery) console.log(`${outputs.length} images. Open ${show(await writeGallery(outputs, out))}`);
  else for (const { file, width, height } of outputs) console.log(`${show(join(out, file))}  ${width}x${height}`);
  const clipped = outputs.filter((output) => output.clipped.length > 0);
  if (clipped.length > 0) {
    console.error(`\nThe text was too long and is cut in:\n${clipped.map(({ file }) => `  ${file}`).join("\n")}\nShorten the title or description.`);
    process.exitCode = 1;
  }
}

if (import.meta.main)
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
