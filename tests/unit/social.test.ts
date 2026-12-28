import { existsSync } from "node:fs";
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { root } from "../../scripts/records.ts";
import { tones, toPng } from "../../src/lib/canvas.ts";
import { jsonSchema } from "../../tools/social/cli.ts";
import { formats, type FormatName } from "../../tools/social/formats.ts";
import { flood } from "../../tools/social/kit.ts";
import { generate, renderCard, sizesOf } from "../../tools/social/render.ts";
import { loadCatalog, resolveCard, type Catalog, type Theme } from "../../tools/social/resolve.ts";
import { cardSchema, templateNames, type TemplateName } from "../../tools/social/schema.ts";

const examples = join(root, "tools/social/examples");
const formatNames = Object.keys(formats) as FormatName[];
let catalog: Catalog;
let folder: string;
beforeAll(async () => {
  catalog = await loadCatalog();
  folder = await mkdtemp(join(tmpdir(), "social-"));
});
afterAll(() => rm(folder, { recursive: true, force: true }));

const card = (changes: Record<string, unknown>) => cardSchema.parse({ name: "test", template: "announcement", title: "Title", ...changes });
const problems = (changes: Record<string, unknown>) =>
  cardSchema.safeParse({ name: "test", template: "announcement", title: "Title", ...changes }).error?.issues.map(({ path }) => String(path[0]));
const size = (name: FormatName) => ({ name, ...formats[name] });

const fill = (length: number, text: string) =>
  text
    .repeat(Math.ceil(length / text.length))
    .slice(0, length)
    .trim();
/** Every text field at the longest length the schema accepts. */
const longest = (template: TemplateName) =>
  card({
    template,
    tone: "blue",
    title: fill(110, "Ağırlığı düşük ve güvenilir çalışma zamanı İĞÜŞÖÇ "),
    description: fill(280, "Bağlantının kimliğini doğrular ve arayanın sözünü kesmesine izin verir. "),
    subtitle: fill(80, "Çok uzun bir ürün adı "),
    label: fill(40, "Uzun kategori "),
    source: fill(90, "Sınama verisi "),
    version: "10.20.30-rc.40",
    command: fill(90, "npm install @kaiwen/paket "),
    locales: ["tr"],
    ...(template === "showcase" && { screenshot: "src/assets/products/ui-chat-dark.png" }),
    ...(["milestone", "research"].includes(template) && {
      stats: Array.from({ length: template === "milestone" ? 1 : 4 }, () => ({ value: "12.345.678.901", label: fill(48, "ölçülen sürüm sayısı ") })),
    }),
    ...(template === "benchmark" && {
      benchmark: { unit: "milisaniye", items: Array.from({ length: 6 }, (_, index) => ({ label: fill(36, "Uzun ölçüm adı "), value: 123456.78 - index })) },
    }),
  });

/** Largest difference between any two pixels in an area. */
async function spread(image: Uint8Array, left: number, top: number, width: number, height: number) {
  const { channels } = await sharp(await sharp(image).extract({ left, top, width, height }).removeAlpha().toBuffer()).stats();
  return Math.max(...channels.map(({ min, max }) => max - min));
}

describe("card files", () => {
  it("accepts every example", async () => {
    for (const file of await readdir(examples)) {
      const json: unknown = JSON.parse(await readFile(join(examples, file), "utf8"));
      for (const item of Array.isArray(json) ? json : [json]) expect(cardSchema.safeParse(item).error, file).toBeUndefined();
    }
  });
  it("has an example for every template", async () => {
    const list = JSON.parse(await readFile(join(examples, "gallery.json"), "utf8")) as { template: string }[];
    expect(new Set(list.map(({ template }) => template))).toEqual(new Set(templateNames));
  });
  it("keeps the editor schema up to date", async () => {
    expect((await readFile(join(root, "tools/social/card.schema.json"), "utf8")).replaceAll("\r\n", "\n")).toBe(jsonSchema());
  });
  it("names the field that is wrong", () => {
    expect(problems({ titel: "x" })).toBeDefined();
    expect(problems({ stats: [{ value: "9", label: "users" }] })).toEqual(["source"]);
    expect(problems({ template: "benchmark" })).toEqual(["benchmark"]);
    expect(problems({ template: "milestone" })).toEqual(["metric"]);
    expect(problems({ template: "release" })).toEqual(["version"]);
    expect(problems({ template: "showcase" })).toEqual(["screenshot"]);
    expect(problems({ title: undefined })).toEqual(["title"]);
    expect(problems({ title: { en: "Only English" }, locales: ["en", "tr"] })).toEqual(["title"]);
    expect(problems({ title: "One text", locales: ["en", "tr"] })).toEqual(["title"]);
    expect(problems({ name: "../outside" })).toEqual(["name"]);
    expect(problems({ image: "https://example.com/a.png" })).toEqual(["image"]);
    expect(problems({ formats: [{ name: "banner", width: 1500, height: 500 }] })).toEqual(["formats"]);
  });
  it("merges formats and platforms without repeats", () => {
    expect(sizesOf(card({ formats: ["square"], platforms: ["instagram", "x"] })).map(({ name }) => name)).toEqual(["square", "portrait", "story", "landscape"]);
    expect(sizesOf(card({})).map(({ name }) => name)).toEqual(["landscape"]);
  });
});

describe("verified data", () => {
  const resolve = (changes: Record<string, unknown>, locale: "en" | "tr" = "en", theme: Theme = "light") =>
    resolveCard(card({ title: undefined, ...changes }), locale, theme, catalog);

  it("fills a release from the snapshot", () => {
    const { repository } = catalog.products.find(({ id }) => id === "prompt-sidecar")!;
    const releases = catalog.snapshot.repositories[`${repository.owner}/${repository.name}`]!.data.releases;
    const newest = releases.toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt))[0]!;
    const content = resolve({ template: "release", product: "prompt-sidecar" }, "tr");
    expect(content.version).toBe(newest.tag.replace(/^v/, ""));
    expect(content.date).toContain(newest.publishedAt.slice(0, 4));
    expect(content.url).toBe("kaiwen.com.tr/tr/products/prompt-sidecar");
  });
  it("refuses versions, dates, products and numbers nobody published", () => {
    expect(() => resolve({ template: "release", product: "kaiwen-gateway", version: "99.0.0" })).toThrow("no published version 99.0.0");
    expect(() => resolve({ template: "release", product: "kaiwen-gateway", date: "2020-01-01" })).toThrow("was published on");
    expect(() => resolve({ product: "secret-project" })).toThrow("no published product");
    const hidden = { ...catalog, products: catalog.products.map((product) => ({ ...product, visibility: "hidden" as const })) };
    expect(() => resolveCard(card({ product: "kaiwen-ui" }), "en", "light", hidden)).toThrow("no published product");
    // This product has no license, so it is not open source.
    expect(() => resolve({ template: "open-source", product: "prompt-sidecar" })).toThrow("no license");
    expect(() => resolve({ image: "missing.png", title: "Title" })).toThrow("does not exist");
  });
  it("finds the logo, color and theme screenshot of a product", () => {
    for (const product of catalog.products.filter(({ visibility }) => visibility === "published")) {
      const content = resolve({ template: "product-launch", product: product.id });
      expect(content.tone, product.id).toEqual(tones[product.tone]);
      if (product.logo) expect(existsSync(content.logo!), product.id).toBe(true);
    }
    expect(resolve({ template: "showcase", product: "kaiwen-ui" }).screenshot).toMatch(/light\.png$/);
    expect(resolve({ template: "showcase", product: "kaiwen-ui" }, "en", "dark").screenshot).toMatch(/dark\.png$/);
  });
});

describe("brand", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  it("uses the colors of the site", async () => {
    const css = await readFile(join(root, "src/styles/tokens.css"), "utf8");
    for (const [name, tone] of Object.entries(tones)) {
      const block = css.match(new RegExp(`\\[data-tone="${name}"\\] \\{([^}]*)\\}`))![1]!;
      const values = [...block.matchAll(/oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)/g)].map((match) => match.slice(1).map(Number));
      [tone.background, tone.ink, tone.deep].forEach((hex, index) => {
        const [lightness, chroma, hue] = values[index]!;
        const [a, b] = [Math.cos, Math.sin].map((turn) => chroma! * turn((hue! * Math.PI) / 180));
        const l = (lightness! + 0.3963377774 * a! + 0.2158037573 * b!) ** 3;
        const m = (lightness! - 0.1055613458 * a! - 0.0638541728 * b!) ** 3;
        const s = (lightness! - 0.0894841775 * a! - 1.291485548 * b!) ** 3;
        const linear = [
          4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
          -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
          -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
        ];
        linear.forEach((value, channel) => {
          const bounded = Math.min(1, Math.max(0, value));
          const encoded = 255 * (bounded <= 0.0031308 ? 12.92 * bounded : 1.055 * bounded ** (1 / 2.4) - 0.055);
          expect(Math.abs(encoded - parseInt(hex.slice(1 + channel * 2, 3 + channel * 2), 16)), `${name} ${hex}`).toBeLessThan(2);
        });
      });
    }
  });
  it("keeps text on color readable", () => {
    for (const [name, tone] of Object.entries(tones))
      for (const theme of ["light", "dark"] as const) {
        const { background, text } = flood({ tone, toned: true, theme });
        const [high, low] = [luminance(background), luminance(text)].sort((a, b) => b - a);
        expect((high! + 0.05) / (low! + 0.05), `${name} ${theme}`).toBeGreaterThanOrEqual(4.5);
      }
  });
});

describe.each(templateNames)("template %s", (template) => {
  it("draws its example in every format without cut text", { timeout: 60_000 }, async () => {
    const list = JSON.parse(await readFile(join(examples, "gallery.json"), "utf8")) as { template: string }[];
    const config = cardSchema.parse(list.find((item) => item.template === template));
    for (const [index, name] of formatNames.entries()) {
      const locale = index % 2 ? "tr" : "en";
      const theme = index % 3 ? "dark" : "light";
      const { svg, clipped } = await renderCard(config, { locale, theme, size: size(name), catalog });
      expect(clipped, name).toEqual([]);
      expect(svg).toContain(`width="${formats[name].width}" height="${formats[name].height}"`);
      expect(svg, "needs no font and no other file").not.toMatch(/<text|href="(?!data:)/);
    }
  });
  it("keeps the longest texts inside the margins", { timeout: 60_000 }, async () => {
    for (const name of ["og", "square", "story"] as const) {
      const { svg } = await renderCard(longest(template), { locale: "tr", theme: "dark", size: size(name), catalog });
      const image = await toPng(svg);
      const { width, height } = formats[name];
      expect(await spread(image, 0, 0, 40, height), `${name}, left`).toBeLessThan(3);
      // These two run off the right edge on purpose.
      if (template !== "showcase" && template !== "announcement") expect(await spread(image, width - 40, 0, 40, height), `${name}, right`).toBeLessThan(3);
    }
  });
});

describe("output", () => {
  it("writes every language, theme, format and file type of a batch", { timeout: 60_000 }, async () => {
    const config = card({
      template: "coming-soon",
      title: { en: "Soon", tr: "Çok yakında, ığüşöç" },
      locales: ["en", "tr"],
      themes: ["light", "dark"],
      formats: [...formatNames, { name: "small", width: 800, height: 600 }],
      output: ["png", "svg"],
    });
    const outputs = await generate([config], { catalog, out: folder });
    expect(outputs).toHaveLength(2 * 2 * 6 * 2);
    expect(new Set(outputs.map(({ file }) => file)).size).toBe(outputs.length);
    for (const { file, width, height } of outputs) {
      const metadata = await sharp(join(folder, file)).metadata();
      expect([metadata.width, metadata.height], file).toEqual([width, height]);
    }
  });
  it("works with nothing but a title", async () => {
    const { clipped } = await renderCard(card({}), { locale: "en", theme: "light", size: size("square"), catalog });
    expect(clipped).toEqual([]);
  });
  it("places a screenshot inside the panel", async () => {
    const path = join(folder, "red.png");
    await sharp({ create: { width: 800, height: 600, channels: 3, background: "#ff0000" } })
      .png()
      .toFile(path);
    const { svg } = await renderCard(card({ template: "showcase", tone: "blue", screenshot: path }), {
      locale: "en",
      theme: "light",
      size: size("landscape"),
      catalog,
    });
    const { data, info } = await sharp(await toPng(svg))
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const pixel = (x: number, y: number) => [...data.subarray((y * info.width + x) * 3, (y * info.width + x) * 3 + 3)];
    expect(pixel(1000, 600)).toEqual([255, 0, 0]);
    expect(pixel(1000, 60)).toEqual([255, 255, 255]);
  });
  it("reports text that had to be cut", async () => {
    const { clipped } = await renderCard(longest("research"), { locale: "tr", theme: "light", size: size("og"), catalog });
    expect(clipped).toHaveLength(1);
  });
});

it("stays out of the site", async () => {
  const files = (await readdir(join(root, "src"), { recursive: true })).filter((file) => /\.(ts|tsx|astro|mjs)$/.test(file));
  for (const file of [...files.map((name) => join(root, "src", name)), join(root, "astro.config.ts"), join(root, "astro.config.mjs")]) {
    if (existsSync(file)) expect(await readFile(file, "utf8"), file).not.toMatch(/(from|import\()\s*["'][^"']*tools\/social|social-output/);
  }
});
