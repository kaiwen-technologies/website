import { z } from "astro/zod";
import { trustedGitHubOwners, trustedNpmMaintainers } from "../config/sources.ts";
import { packageData, type PackageData } from "../schemas/snapshot.ts";
import { pointsToTrustedRepository } from "./identity.ts";
import { getJson, type HttpOptions } from "./http.ts";

const apiPackage = z.object({
  name: z.string(),
  "dist-tags": z.object({ latest: z.string() }),
  time: z.record(z.string(), z.string()),
  license: z.string().nullish(),
  repository: z.union([z.string(), z.object({ url: z.string() })]).nullish(),
  maintainers: z.array(z.object({ name: z.string() })),
});

export function normalizeNpm(payload: unknown, downloads: unknown): PackageData {
  const item = apiPackage.parse(payload);
  const repository = typeof item.repository === "string" ? item.repository : item.repository?.url;
  const maintained = item.maintainers.some((person) => (trustedNpmMaintainers as readonly string[]).includes(person.name));
  if (!maintained || !pointsToTrustedRepository([repository], trustedGitHubOwners)) throw new Error(`${item.name} on npm is not from a trusted account`);
  const version = item["dist-tags"].latest;
  const count = z.object({ downloads: z.number() }).safeParse(downloads);
  return packageData.parse({
    registry: "npm",
    name: item.name,
    version,
    prerelease: version.includes("-"),
    license: item.license ?? null,
    publishedAt: item.time[version] ?? null,
    url: `https://www.npmjs.com/package/${item.name}`,
    requires: null,
    metrics: count.success ? { downloads: count.data.downloads, window: "last-month" } : null,
  });
}

export async function fetchNpm(name: string, options: HttpOptions = {}) {
  const [payload, downloads] = await Promise.all([
    getJson(`https://registry.npmjs.org/${name.replace("/", "%2f")}`, options),
    getJson(`https://api.npmjs.org/downloads/point/last-month/${name}`, { ...options, attempts: 1 }).catch(() => null),
  ]);
  return normalizeNpm(payload, downloads);
}
