import type { AssetRule } from "../schemas/product.ts";
import type { Release, ReleaseAsset } from "../schemas/snapshot.ts";

export interface Download {
  rule: AssetRule;
  asset: ReleaseAsset;
}
export interface DownloadableRelease {
  release: Release;
  downloads: Download[];
}

const sourceArchive = /(^source|\.tar\.(gz|xz|bz2)$|[-_.](src|source)\.zip$)/i;

/** Files of one release that match the product's explicit rules. A rule never matches two files. */
export function matchAssets(release: Release, rules: AssetRule[]): Download[] {
  return rules.flatMap((rule) => {
    const pattern = new RegExp(rule.pattern);
    const matches = release.assets.filter(({ name }) => pattern.test(name) && name.toLowerCase().endsWith(`.${rule.kind}`) && !sourceArchive.test(name));
    return matches.length === 1 ? [{ rule, asset: matches[0]! }] : [];
  });
}

/** Releases that have at least one valid file, newest first. */
export function downloadableReleases(releases: Release[], config: { assets: AssetRule[]; allowPrereleaseDownloads: boolean }): DownloadableRelease[] {
  return releases
    .filter((release) => config.allowPrereleaseDownloads || !release.prerelease)
    .toSorted((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((release) => ({ release, downloads: matchAssets(release, config.assets) }))
    .filter((item) => item.downloads.length > 0);
}

/** One list for the changelog and the feeds, without duplicates, newest first. */
export function mergeReleases<T>(groups: { product: T; source: string; releases: Release[] }[]): { product: T; release: Release; guid: string }[] {
  const seen = new Set<string>();
  return groups
    .flatMap(({ product, source, releases }) => releases.map((release) => ({ product, release, guid: `github:${source.toLowerCase()}:${release.id}` })))
    .filter(({ guid }) => !seen.has(guid) && seen.add(guid))
    .toSorted((a, b) => b.release.publishedAt.localeCompare(a.release.publishedAt));
}

export function installCommand(template: string, version: string | null): string | null {
  if (!template.includes("{version}")) return template;
  return version ? template.replaceAll("{version}", version) : null;
}
