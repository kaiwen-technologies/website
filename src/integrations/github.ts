import { z } from "astro/zod";
import { trustedGitHubOwners } from "../config/sources.ts";
import { repositoryData, type RepositoryData } from "../schemas/snapshot.ts";
import { getJson, type HttpOptions } from "./http.ts";

const apiRepository = z.object({
  name: z.string(),
  owner: z.object({ login: z.string() }),
  private: z.boolean(),
  html_url: z.string(),
  description: z.string().nullable(),
  license: z.object({ spdx_id: z.string().nullable() }).nullable(),
  language: z.string().nullable(),
  pushed_at: z.string(),
  stargazers_count: z.number(),
});

const apiReleases = z.array(
  z.object({
    id: z.number(),
    tag_name: z.string(),
    name: z.string().nullable(),
    draft: z.boolean(),
    prerelease: z.boolean(),
    published_at: z.string().nullable(),
    html_url: z.string(),
    body: z.string().nullable(),
    assets: z.array(
      z.object({
        name: z.string(),
        size: z.number(),
        state: z.string(),
        browser_download_url: z.string(),
        digest: z.string().nullish(),
      }),
    ),
  }),
);

const maxNotes = 20_000;

export function normalizeRepository(repository: unknown, releases: unknown): RepositoryData {
  const repo = apiRepository.parse(repository);
  if (repo.private) throw new Error(`${repo.name} is private`);
  if (!(trustedGitHubOwners as readonly string[]).includes(repo.owner.login)) throw new Error(`Untrusted owner ${repo.owner.login}`);
  const assetPrefix = `https://github.com/${repo.owner.login}/${repo.name}/releases/download/`.toLowerCase();
  const spdx = repo.license?.spdx_id;
  return repositoryData.parse({
    owner: repo.owner.login,
    name: repo.name,
    url: repo.html_url,
    description: repo.description,
    license: spdx && spdx !== "NOASSERTION" ? spdx : null,
    language: repo.language,
    pushedAt: repo.pushed_at,
    metrics: { stars: repo.stargazers_count },
    releases: apiReleases
      .parse(releases)
      .filter((item) => !item.draft && item.published_at)
      .map((item) => ({
        id: item.id,
        tag: item.tag_name,
        name: item.name?.trim() || item.tag_name,
        prerelease: item.prerelease,
        publishedAt: item.published_at,
        url: item.html_url,
        notes: (item.body ?? "").replaceAll("\r\n", "\n").slice(0, maxNotes),
        assets: item.assets
          .filter((asset) => asset.state === "uploaded" && asset.browser_download_url.toLowerCase().startsWith(assetPrefix))
          .map((asset) => ({
            name: asset.name,
            size: asset.size,
            url: asset.browser_download_url,
            sha256: asset.digest?.startsWith("sha256:") ? asset.digest.slice(7) : null,
          })),
      }))
      .sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!)),
  });
}

export async function fetchRepository(owner: string, name: string, options: HttpOptions & { token?: string } = {}) {
  const headers: Record<string, string> = { "x-github-api-version": "2022-11-28", ...options.headers };
  if (options.token) headers.authorization = `Bearer ${options.token}`;
  const base = `https://api.github.com/repos/${owner}/${name}`;
  const [repository, releases] = await Promise.all([getJson(base, { ...options, headers }), getJson(`${base}/releases?per_page=100`, { ...options, headers })]);
  return normalizeRepository(repository, releases);
}
