import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { toPng, toSvg } from "../../src/lib/canvas.ts";
import type { Locale } from "../../src/config/site.ts";
import { formats, platforms, type FormatName } from "./formats.ts";
import { createCard } from "./kit.ts";
import { resolveCard, type Catalog, type Theme } from "./resolve.ts";
import type { CardConfig } from "./schema.ts";
import { templates } from "./templates/index.ts";

export interface Size {
  name: string;
  width: number;
  height: number;
}
/** Named formats, the formats of each platform and custom sizes, without repeats. Without any: the landscape post. */
export function sizesOf(config: Pick<CardConfig, "formats" | "platforms">): Size[] {
  const named = (name: FormatName) => ({ name, ...formats[name] });
  const all = [
    ...(config.formats ?? []).map((format) => (typeof format === "string" ? named(format) : format)),
    ...(config.platforms ?? []).flatMap((platform) => platforms[platform].map(named)),
  ];
  const unique = [...new Map(all.map((size) => [size.name, size])).values()];
  return unique.length > 0 ? unique : [named("landscape")];
}

export async function renderCard(config: CardConfig, options: { locale: Locale; theme: Theme; size: Size; catalog: Catalog; directory?: string }) {
  const { locale, theme, size, catalog, directory } = options;
  const card = createCard(resolveCard(config, locale, theme, catalog, directory), size.width, size.height);
  const svg = await toSvg(await templates[config.template](card), size);
  return { svg, clipped: card.clipped };
}

export interface Output {
  card: string;
  template: string;
  locale: Locale;
  theme: Theme;
  format: string;
  width: number;
  height: number;
  /** Path relative to the output folder. */
  file: string;
  clipped: string[];
}
export async function generate(configs: CardConfig[], options: { catalog: Catalog; out: string; directory?: string }): Promise<Output[]> {
  const jobs: (() => Promise<Output[]>)[] = [];
  for (const config of configs)
    for (const locale of config.locales)
      for (const theme of config.themes)
        for (const size of sizesOf(config))
          jobs.push(async () => {
            const outputs: Output[] = [];
            const { svg, clipped } = await renderCard(config, { ...options, locale, theme, size });
            for (const type of config.output) {
              const file = `${config.name}/${config.name}-${locale}-${theme}-${size.name}.${type}`;
              const path = join(options.out, file);
              await mkdir(dirname(path), { recursive: true });
              await writeFile(path, type === "svg" ? svg : await toPng(svg));
              outputs.push({
                card: config.name,
                template: config.template,
                locale,
                theme,
                format: size.name,
                width: size.width,
                height: size.height,
                file,
                clipped,
              });
            }
            return outputs;
          });
  // A few at a time: writing PNG files runs beside the drawing.
  const results: Output[][] = [];
  let next = 0;
  await Promise.all(
    Array.from({ length: 4 }, async () => {
      while (next < jobs.length) {
        const index = next++;
        results[index] = await jobs[index]!();
      }
    }),
  );
  return results.flat();
}
