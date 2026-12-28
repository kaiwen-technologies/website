import { z } from "astro/zod";
import { trustedGitHubOwners } from "../config/sources.ts";
import { packageData, type PackageData } from "../schemas/snapshot.ts";
import { pointsToTrustedRepository } from "./identity.ts";
import { getJson, type HttpOptions } from "./http.ts";

const apiPackage = z.object({
  info: z.object({
    name: z.string(),
    version: z.string(),
    license: z.string().nullish(),
    license_expression: z.string().nullish(),
    requires_python: z.string().nullish(),
    project_urls: z.record(z.string(), z.string()).nullish(),
  }),
  urls: z.array(z.object({ upload_time_iso_8601: z.string() })),
});

export function normalizePypi(payload: unknown): PackageData {
  const { info, urls } = apiPackage.parse(payload);
  if (!pointsToTrustedRepository(Object.values(info.project_urls ?? {}), trustedGitHubOwners)) {
    throw new Error(`${info.name} on PyPI is not from a trusted account`);
  }
  const license = info.license_expression ?? info.license;
  return packageData.parse({
    registry: "pypi",
    name: info.name,
    version: info.version,
    prerelease: /(a|b|rc|\.dev)\d+/.test(info.version),
    license: license && license.length <= 40 ? license : null,
    publishedAt: urls[0]?.upload_time_iso_8601 ?? null,
    url: `https://pypi.org/project/${info.name}/`,
    requires: info.requires_python ? `Python ${info.requires_python}` : null,
    // PyPI's own API does not report downloads, so none are shown.
    metrics: null,
  });
}

export const fetchPypi = async (name: string, options: HttpOptions = {}) => normalizePypi(await getJson(`https://pypi.org/pypi/${name}/json`, options));
