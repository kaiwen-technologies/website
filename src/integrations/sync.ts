import { createHash } from "node:crypto";
import type { ProductRecord } from "../schemas/product.ts";
import type { ResearchRecord } from "../schemas/research.ts";
import { snapshotSchema, type Snapshot } from "../schemas/snapshot.ts";
import { fetchCrate } from "./crates.ts";
import { fetchRepository } from "./github.ts";
import type { HttpOptions } from "./http.ts";
import { fetchHub } from "./huggingface.ts";
import { fetchNpm } from "./npm.ts";
import { fetchPypi } from "./pypi.ts";

export const emptySnapshot: Snapshot = { version: 1, repositories: {}, packages: {}, hub: {} };

export const repositoryKey = (owner: string, name: string) => `${owner}/${name}`;
export const packageKey = (registry: string, name: string) => `${registry}:${name}`;

type Section = "repositories" | "packages" | "hub";
interface Job {
  section: Section;
  key: string;
  source: string;
  run: () => Promise<unknown>;
}

export interface SyncResult {
  snapshot: Snapshot;
  /** Sources that failed. Each kept its previous entry, or is absent when there was none. */
  failures: { key: string; reason: string; kept: boolean }[];
}

/** Only published records are requested, so the snapshot can never describe a hidden product. */
export function planJobs(products: ProductRecord[], research: ResearchRecord[], options: HttpOptions & { token?: string }): Job[] {
  const jobs: Job[] = [];
  for (const { repository, packages } of products.filter((item) => item.visibility === "published")) {
    const { owner, name } = repository;
    jobs.push({
      section: "repositories",
      key: repositoryKey(owner, name),
      source: `https://github.com/${owner}/${name}`,
      run: () => fetchRepository(owner, name, options),
    });
    for (const item of packages) {
      const { token: _token, ...plain } = options;
      const provider = { npm: fetchNpm, pypi: fetchPypi, crates: fetchCrate }[item.registry];
      const host = { npm: "https://www.npmjs.com/package/", pypi: "https://pypi.org/project/", crates: "https://crates.io/crates/" }[item.registry];
      jobs.push({ section: "packages", key: packageKey(item.registry, item.name), source: host + item.name, run: () => provider(item.name, plain) });
    }
  }
  for (const { huggingface } of research.filter((item) => item.visibility === "published")) {
    if (!huggingface) continue;
    const { token: _token, ...plain } = options;
    jobs.push({
      section: "hub",
      key: huggingface.id,
      source: `https://huggingface.co/${huggingface.type === "dataset" ? "datasets/" : ""}${huggingface.id}`,
      run: () => fetchHub(huggingface.type, huggingface.id, plain),
    });
  }
  return [...new Map(jobs.map((job) => [`${job.section}/${job.key}`, job])).values()];
}

export async function synchronize(jobs: Job[], previous: Snapshot, now = new Date()): Promise<SyncResult> {
  const next = structuredClone(emptySnapshot);
  const failures: SyncResult["failures"] = [];
  await Promise.all(
    jobs.map(async ({ section, key, source, run }) => {
      try {
        next[section][key] = { fetchedAt: now.toISOString(), source, data: (await run()) as never };
      } catch (error) {
        const last = previous[section][key];
        if (last) next[section][key] = last as never;
        failures.push({ key, reason: error instanceof Error ? error.message : String(error), kept: Boolean(last) });
      }
    }),
  );
  for (const section of ["repositories", "packages", "hub"] as const) {
    next[section] = Object.fromEntries(Object.entries(next[section]).sort(([a], [b]) => a.localeCompare(b))) as never;
  }
  return { snapshot: snapshotSchema.parse(next), failures };
}

/** True when the oldest entry is more than `days` old. A quiet site is still rebuilt before it calls its own data stale. */
export function isOlderThan(snapshot: Snapshot, days: number, now = Date.now()): boolean {
  const times = [snapshot.repositories, snapshot.packages, snapshot.hub].flatMap((section) =>
    Object.values(section).map((entry) => Date.parse(entry.fetchedAt)),
  );
  return times.length > 0 && now - Math.min(...times) > days * 86_400_000;
}

/** When the snapshot was last written. The deploy workflow keeps the last deployed copy, so there it is the time of that deployment. */
export function newestFetch(snapshot: Snapshot): number {
  return Math.max(
    0,
    ...[snapshot.repositories, snapshot.packages, snapshot.hub].flatMap((section) => Object.values(section).map((entry) => Date.parse(entry.fetchedAt))),
  );
}

/** Identifies the content. Fetch times, counters and push dates change without anything new to publish. */
export function contentHash(snapshot: Snapshot): string {
  const ignored = new Set(["fetchedAt", "metrics", "pushedAt"]);
  const stable = JSON.stringify(snapshot, (key, value) => (ignored.has(key) ? undefined : value));
  return createHash("sha256").update(stable).digest("hex");
}
