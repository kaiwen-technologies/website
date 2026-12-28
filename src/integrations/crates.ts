import { z } from "astro/zod";
import { trustedGitHubOwners } from "../config/sources.ts";
import { packageData, type PackageData } from "../schemas/snapshot.ts";
import { pointsToTrustedRepository } from "./identity.ts";
import { getJson, type HttpOptions } from "./http.ts";

const apiCrate = z.object({
  crate: z.object({ name: z.string(), max_version: z.string(), repository: z.string().nullish() }),
  versions: z.array(z.object({ num: z.string(), license: z.string().nullish(), created_at: z.string(), rust_version: z.string().nullish() })),
});

export function normalizeCrate(payload: unknown): PackageData {
  const { crate, versions } = apiCrate.parse(payload);
  if (!pointsToTrustedRepository([crate.repository], trustedGitHubOwners)) throw new Error(`${crate.name} on crates.io is not from a trusted account`);
  const current = versions.find((item) => item.num === crate.max_version);
  return packageData.parse({
    registry: "crates",
    name: crate.name,
    version: crate.max_version,
    prerelease: crate.max_version.includes("-"),
    license: current?.license ?? null,
    publishedAt: current ? new Date(current.created_at).toISOString() : null,
    url: `https://crates.io/crates/${crate.name}`,
    requires: current?.rust_version ? `Rust ${current.rust_version}+` : null,
    metrics: null,
  });
}

export const fetchCrate = async (name: string, options: HttpOptions = {}) => normalizeCrate(await getJson(`https://crates.io/api/v1/crates/${name}`, options));
