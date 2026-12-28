/** Turns a card file into finished content. Everything about a product comes from the catalog and the verified snapshot. */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, resolve as resolvePath } from "node:path";
import { loadRecords, root, snapshotPath } from "../../scripts/records.ts";
import { site, type Locale } from "../../src/config/site.ts";
import { formatDate, formatNumber, localizePath } from "../../src/i18n/index.ts";
import { packageKey, repositoryKey } from "../../src/integrations/sync.ts";
import { tones, type Tone, type ToneName } from "../../src/lib/canvas.ts";
import { installCommand } from "../../src/lib/releases.ts";
import { snapshotSchema } from "../../src/schemas/snapshot.ts";
import type { CardConfig, TemplateName, Text } from "./schema.ts";

export type Theme = "light" | "dark";
export interface Bar {
  label: string;
  value: number;
  display: string;
  highlight: boolean;
}
export interface Content {
  template: TemplateName;
  locale: Locale;
  theme: Theme;
  /** Product or model name, shown at the top left. */
  name?: string;
  product?: string;
  label: string;
  title: string;
  description?: string;
  version?: string;
  date?: string;
  stats: { value: string; label: string }[];
  bars: Bar[];
  /** One line under numbers: source, method or license. */
  note?: string;
  command?: string;
  repository?: string;
  facts: string[];
  tone: Tone;
  toned: boolean;
  logo?: string;
  image?: string;
  screenshot?: string;
  url: string;
}

const words = {
  en: {
    "product-launch": "New product",
    release: "New version",
    prerelease: "Pre-release",
    feature: "Feature",
    benchmark: "Measured",
    research: "Research",
    milestone: "Milestone",
    "open-source": "Open source",
    announcement: "Announcement",
    "coming-soon": "Coming soon",
    showcase: "In use",
    source: "Source",
    "github-stars": "stars on GitHub",
    "huggingface-downloads": "downloads on Hugging Face in the last month",
    perplexity: "Perplexity increase on Turkish text, lower is better",
    compared: "The recommended file next to uncalibrated files of similar size, measured against BF16.",
  },
  tr: {
    "product-launch": "Yeni ürün",
    release: "Yeni sürüm",
    prerelease: "Ön sürüm",
    feature: "Özellik",
    benchmark: "Ölçüm",
    research: "Araştırma",
    milestone: "Dönüm noktası",
    "open-source": "Açık kaynak",
    announcement: "Duyuru",
    "coming-soon": "Yakında",
    showcase: "Kullanımda",
    source: "Kaynak",
    "github-stars": "GitHub yıldızı",
    "huggingface-downloads": "Hugging Face indirmesi, son bir ayda",
    perplexity: "Türkçe metinde perplexity artışı, düşük olan daha iyi",
    compared: "Önerilen dosya, benzer boyuttaki kalibre edilmemiş dosyalarla birlikte. Ölçüt BF16.",
  },
} as const;

export async function loadCatalog() {
  const { products, research } = await loadRecords();
  const snapshot = snapshotSchema.parse(JSON.parse(await readFile(snapshotPath, "utf8")));
  return { products, research, snapshot };
}
export type Catalog = Awaited<ReturnType<typeof loadCatalog>>;

const clean = (version: string) => version.replace(/^v/, "");

export function resolveCard(config: CardConfig, locale: Locale, theme: Theme, catalog: Catalog, directory = root): Content {
  const fail = (message: string): never => {
    throw new Error(`${config.name}: ${message}`);
  };
  const say = (value: Text | undefined) => (typeof value === "object" ? value[locale] : value);
  const word = words[locale];
  const file = (path: string | undefined) => {
    if (!path) return undefined;
    const full = resolvePath(directory, path);
    return existsSync(full) ? full : fail(`${path} does not exist`);
  };
  const asset = (path: string | undefined) => (path ? join(root, "src/content/products", path) : undefined);

  // A hidden record is treated like a missing one, so nothing unannounced can slip into an image.
  const product = config.product ? catalog.products.find(({ id, visibility }) => id === config.product && visibility === "published") : undefined;
  if (config.product && !product)
    fail(
      `no published product "${config.product}". Known: ${catalog.products
        .filter((item) => item.visibility === "published")
        .map(({ id }) => id)
        .join(", ")}`,
    );
  const research = config.research ? catalog.research.find(({ id, visibility }) => id === config.research && visibility === "published") : undefined;
  if (config.research && !research) fail(`no published research "${config.research}"`);

  const repository = product && catalog.snapshot.repositories[repositoryKey(product.repository.owner, product.repository.name)]?.data;
  const packages = (product?.packages ?? []).flatMap((item) => catalog.snapshot.packages[packageKey(item.registry, item.name)]?.data ?? []);
  const hub = research?.huggingface && catalog.snapshot.hub[research.huggingface.id];

  // Version and date: only what GitHub or a registry has published.
  let version = config.version;
  let date = config.date;
  let prerelease = false;
  if (product && (config.template === "release" || config.version)) {
    const known = [
      ...(repository?.releases ?? []).map((item) => ({ version: item.tag, date: item.publishedAt, prerelease: item.prerelease })),
      ...packages.slice(0, 1).map((item) => ({ version: item.version, date: item.publishedAt, prerelease: item.prerelease })),
    ].toSorted((a, b) => (b.date ?? "").localeCompare(a.date ?? ""));
    const match = config.version ? known.find((item) => clean(item.version) === clean(config.version!)) : known[0];
    if (!match)
      return fail(
        config.version
          ? `${product.name} has no published version ${config.version}. Known: ${known.map((item) => item.version).join(", ") || "none"}. Run pnpm sync if it is new`
          : `${product.name} has no published version yet`,
      );
    const published = match.date?.slice(0, 10);
    if (config.date && config.date !== published) fail(`${match.version} was published on ${published}, not on ${config.date}`);
    version = clean(match.version);
    date = published;
    prerelease = match.prerelease;
  }

  const stats = (config.stats ?? []).map(({ value, label }) => ({ value: say(value)!, label: say(label)! }));
  let note = config.source && `${word.source}: ${say(config.source)}`;
  if (config.metric) {
    const value = config.metric === "github-stars" ? repository?.metrics.stars : hub?.data.metrics.downloads;
    const seen =
      config.metric === "github-stars"
        ? catalog.snapshot.repositories[repositoryKey(product!.repository.owner, product!.repository.name)]?.fetchedAt
        : hub?.fetchedAt;
    if (!value) return fail(`there is no verified number above zero for ${config.metric}`);
    stats.unshift({ value: formatNumber(value, locale), label: word[config.metric] });
    note = `${config.metric === "github-stars" ? "GitHub" : "Hugging Face"}, ${formatDate(seen!, locale)}`;
  }

  let bars: Bar[] = [];
  let benchmarkTitle: string | undefined;
  if (config.benchmark) {
    const { items, unit } = config.benchmark;
    bars = items.map(({ label, value, highlight }) => ({ label: say(label)!, value, highlight, display: display(value, unit, locale) }));
  } else if (config.template === "benchmark" && research) {
    const rows = research.measurements?.rows ?? fail("this research has no measurements");
    const best = rows.find(({ name }) => name === research.measurements!.highlight);
    // The recommended file and the plain files around its size, so the choice is not cherry-picked by hand.
    const plain = rows.filter(({ calibrated }) => !calibrated).toSorted((a, b) => Math.abs(a.sizeGiB - best!.sizeGiB) - Math.abs(b.sizeGiB - best!.sizeGiB));
    bars = [best!, ...plain.slice(0, 4)]
      .toSorted((a, b) => a.sizeGiB - b.sizeGiB)
      .map((row) => ({
        label: `${row.name}, ${formatNumber(row.sizeGiB, locale, { maximumFractionDigits: 1 })} GiB`,
        value: row.perplexityIncrease,
        display: display(row.perplexityIncrease, "%", locale),
        highlight: row === best,
      }));
    benchmarkTitle = word.perplexity;
    note = `${word.source}: huggingface.co/kaiwen-technologies`;
  }
  if (config.template === "research" && research && stats.length === 0) {
    const rows = research.measurements?.rows ?? [];
    const best = rows.find(({ name }) => name === research.measurements?.highlight);
    if (best)
      stats.push(
        { value: String(rows.length), label: locale === "tr" ? "ölçülmüş sürüm" : "measured versions" },
        { value: `${formatNumber(best.sizeGiB, locale, { maximumFractionDigits: 1 })} GiB`, label: best.name },
        {
          value: display(best.perplexityIncrease, "%", locale),
          label: locale === "tr" ? "BF16'ya göre perplexity artışı" : "perplexity increase against BF16",
        },
      );
    // Credit for the original work goes with it.
    note ??= research.attribution[locale];
  }

  const main = product?.packages[0];
  const command =
    config.command ?? (config.template === "open-source" && main ? installCommand(main.install, packages[0]?.version ?? null) : null) ?? undefined;
  const license = repository?.license ?? packages[0]?.license ?? research?.license.name;
  const shot = product?.gallery[0];
  const screenshot = file(config.screenshot) ?? asset(theme === "dark" ? (shot?.dark ?? shot?.light) : shot?.light);
  if (config.template === "showcase" && !screenshot) fail(`${product?.name} has no screenshot in the catalog. Set "screenshot"`);
  if (config.template === "open-source" && product && !license) fail(`${product.name} has no license, so it must not be announced as open source`);

  const path = product ? `/products/${product.slug}/` : research ? `/research/${research.slug}/` : "/";
  const tone = config.tone ?? (product?.tone as ToneName | undefined);
  const neutral: Tone =
    theme === "light" ? { background: "#000000", ink: "#ffffff", deep: "#8a8a8a" } : { background: "#ffffff", ink: "#000000", deep: "#767676" };
  return {
    template: config.template,
    locale,
    theme,
    name: say(config.subtitle) ?? product?.name ?? research?.name,
    product: product?.id,
    label: say(config.label) ?? (config.template === "release" && prerelease ? word.prerelease : word[config.template]),
    title: say(config.title) ?? benchmarkTitle ?? product?.tagline[locale] ?? research!.title[locale],
    description: say(config.description) ?? (benchmarkTitle ? word.compared : (product ?? research)?.summary[locale]),
    version,
    date: date && formatDate(date, locale),
    stats,
    bars,
    note,
    command,
    repository: product && `${product.repository.owner}/${product.repository.name}`,
    facts: [license, repository?.language].filter((item): item is string => !!item),
    tone: tone ? tones[tone] : neutral,
    toned: !!tone,
    logo: asset(product?.logo),
    image: file(config.image),
    screenshot,
    url: (config.url ?? site.url + localizePath(path, locale)).replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""),
  };
}

function display(value: number, unit: string, locale: Locale) {
  const number = formatNumber(value, locale, { maximumFractionDigits: 2 });
  if (unit === "%") return locale === "tr" ? `%${number}` : `${number}%`;
  return unit ? `${number} ${unit}` : number;
}
