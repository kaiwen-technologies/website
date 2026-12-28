import { z } from "astro/zod";
import { httpsUrl } from "./common.ts";

export const releaseAsset = z.object({
  name: z.string(),
  size: z.number().int().nonnegative(),
  url: httpsUrl,
  /** SHA-256 as computed and reported by GitHub, when available. */
  sha256: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .nullable(),
});

export const release = z.object({
  id: z.number().int(),
  tag: z.string(),
  name: z.string(),
  prerelease: z.boolean(),
  publishedAt: z.iso.datetime(),
  url: httpsUrl,
  notes: z.string(),
  assets: z.array(releaseAsset),
});

const entry = <T extends z.ZodType>(data: T) => z.object({ fetchedAt: z.iso.datetime(), source: httpsUrl, data });

export const repositoryData = z.object({
  owner: z.string(),
  name: z.string(),
  url: httpsUrl,
  description: z.string().nullable(),
  license: z.string().nullable(),
  language: z.string().nullable(),
  pushedAt: z.iso.datetime(),
  metrics: z.object({ stars: z.number().int() }),
  releases: z.array(release),
});

export const packageData = z.object({
  registry: z.enum(["npm", "pypi", "crates"]),
  name: z.string(),
  version: z.string(),
  prerelease: z.boolean(),
  license: z.string().nullable(),
  publishedAt: z.iso.datetime().nullable(),
  url: httpsUrl,
  requires: z.string().nullable(),
  metrics: z.object({ downloads: z.number().int(), window: z.literal("last-month") }).nullable(),
});

export const hubData = z.object({
  id: z.string(),
  type: z.enum(["model", "dataset"]),
  url: httpsUrl,
  updatedAt: z.iso.datetime(),
  license: z.string().nullable(),
  metrics: z.object({ downloads: z.number().int(), likes: z.number().int(), window: z.literal("last-month") }),
});

export const snapshotSchema = z.object({
  version: z.literal(1),
  repositories: z.record(z.string(), entry(repositoryData)),
  packages: z.record(z.string(), entry(packageData)),
  hub: z.record(z.string(), entry(hubData)),
});

export type Snapshot = z.infer<typeof snapshotSchema>;
export type Release = z.infer<typeof release>;
export type ReleaseAsset = z.infer<typeof releaseAsset>;
export type RepositoryData = z.infer<typeof repositoryData>;
export type PackageData = z.infer<typeof packageData>;
export type HubData = z.infer<typeof hubData>;
