import { getCollection, type CollectionEntry } from "astro:content";
import type { Locale } from "../config/site.ts";
import { staleAfterDays } from "../config/sources.ts";
import generated from "../data/generated/snapshot.json";
import { packageKey, repositoryKey } from "../integrations/sync.ts";
import { snapshotSchema, type PackageData, type RepositoryData } from "../schemas/snapshot.ts";
import type { Placement } from "../schemas/announcement.ts";
import { announcementProblems, buildTime, visibleIn } from "./announcements.ts";
import { catalogProblems, isPublished } from "./catalog.ts";
import { downloadableReleases, installCommand, mergeReleases } from "./releases.ts";

export type Product = CollectionEntry<"products">["data"];
export type Research = CollectionEntry<"research">["data"];
export type Announcement = CollectionEntry<"announcements">["data"];
export type Article = CollectionEntry<"journal">;

const snapshot = snapshotSchema.parse(generated);

/** The only way pages read products. Hidden records are dropped here. */
export async function getProducts(): Promise<Product[]> {
  const entries = await getCollection("products");
  const problems = catalogProblems(entries.map(({ id, data }) => ({ file: id, data })));
  if (problems.length > 0) throw new Error(`Invalid catalog:\n${problems.join("\n")}`);
  return entries
    .map(({ data }) => data)
    .filter(isPublished)
    .sort((a, b) => a.order - b.order);
}

export async function getResearch(): Promise<Research[]> {
  return (await getCollection("research"))
    .map(({ data }) => data)
    .filter(isPublished)
    .sort((a, b) => a.order - b.order);
}

/** The only way pages read announcements. Drafts and entries outside their dates never leave this function. */
export async function getAnnouncements(placement: Placement): Promise<Announcement[]> {
  const entries = await getCollection("announcements");
  const products = (await getProducts()).map(({ id }) => id);
  const problems = announcementProblems(
    entries.map(({ id, data }) => ({ file: id, data })),
    products,
  );
  if (problems.length > 0) throw new Error(`Invalid announcements:\n${problems.join("\n")}`);
  return visibleIn(
    entries.map(({ data }) => data),
    placement,
    buildTime(),
  );
}

export async function getArticles(locale: Locale): Promise<Article[]> {
  const now = Date.now();
  return (await getCollection("journal"))
    .filter(({ id, data }) => id.startsWith(`${locale}/`) && !data.draft && data.published.getTime() <= now)
    .sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
}
export const articleSlug = (article: Article) => article.id.slice(3);

export const repositoryOf = ({ repository }: Product): RepositoryData | null =>
  snapshot.repositories[repositoryKey(repository.owner, repository.name)]?.data ?? null;
export const repositoryUrl = ({ repository }: Product) => `https://github.com/${repository.owner}/${repository.name}`;
export const packageOf = (item: { registry: string; name: string }): PackageData | null =>
  snapshot.packages[packageKey(item.registry, item.name)]?.data ?? null;
export const hubOf = (research: Research) => (research.huggingface ? (snapshot.hub[research.huggingface.id]?.data ?? null) : null);

export const isApplication = (product: Product) => product.releases.assets.length > 0;
export const downloadsOf = (product: Product) => downloadableReleases(repositoryOf(product)?.releases ?? [], product.releases);

export function packagesOf(product: Product) {
  return product.packages.map((item) => {
    const verified = packageOf(item);
    return { ...item, verified, command: installCommand(item.install, verified?.version ?? null) };
  });
}

/** Version shown for the whole product: the newest download, else its first package, else its newest release. */
export function versionOf(product: Product): { version: string; date: string | null; prerelease: boolean } | null {
  const download = downloadsOf(product)[0]?.release;
  if (download) return { version: download.tag, date: download.publishedAt, prerelease: download.prerelease };
  const main = packagesOf(product)[0]?.verified;
  if (main) return { version: main.version, date: main.publishedAt, prerelease: main.prerelease };
  const latest = repositoryOf(product)?.releases[0];
  return latest ? { version: latest.tag, date: latest.publishedAt, prerelease: latest.prerelease } : null;
}

export async function getReleases() {
  const products = await getProducts();
  return mergeReleases(
    products.map((product) => ({ product, source: `${product.repository.owner}/${product.repository.name}`, releases: repositoryOf(product)?.releases ?? [] })),
  );
}

/** Oldest fetch time in the snapshot, so the page never claims to be fresher than its data. */
export const dataDate = (() => {
  const times = [snapshot.repositories, snapshot.packages, snapshot.hub].flatMap((section) => Object.values(section).map((entry) => entry.fetchedAt)).sort();
  return times[0] ?? null;
})();
export const dataIsStale = dataDate !== null && Date.now() - new Date(dataDate).getTime() > staleAfterDays * 86_400_000;
