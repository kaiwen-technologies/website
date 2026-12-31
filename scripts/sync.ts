/**
 * Refreshes src/data/generated/snapshot.json from GitHub, the registries and Hugging Face.
 * A source that fails keeps its last good entry. GITHUB_TOKEN is optional and only raises the rate limit.
 */
import { appendFile, readFile, writeFile } from "node:fs/promises";
import { contentHash, emptySnapshot, isOlderThan, newestFetch, planJobs, synchronize } from "../src/integrations/sync.ts";
import { timedContent } from "../src/lib/announcements.ts";
import { snapshotSchema, type Snapshot } from "../src/schemas/snapshot.ts";
import { loadAnnouncements, loadRecords, snapshotPath } from "./records.ts";

async function readPrevious(): Promise<Snapshot> {
  try {
    return snapshotSchema.parse(JSON.parse(await readFile(snapshotPath, "utf8")));
  } catch (error) {
    console.warn(`No usable previous snapshot (${error instanceof Error ? error.message.split("\n")[0] : error}).`);
    return emptySnapshot;
  }
}

const previous = await readPrevious();
const { products, research } = await loadRecords();
const jobs = planJobs(products, research, { token: process.env.GITHUB_TOKEN });
const { snapshot, failures } = await synchronize(jobs, previous);

for (const { key, reason, kept } of failures) console.warn(`${key}: ${reason}. ${kept ? "Kept the last good data." : "No earlier data, omitted."}`);
if (jobs.length > 0 && failures.length === jobs.length) {
  console.error("Every source failed. The snapshot was not changed.");
  process.exit(1);
}

// An announcement that started or ended since the last deployment, or a new year, is a change as well.
const announcements = await loadAnnouncements();
const timePassed = timedContent(announcements, newestFetch(previous)) !== timedContent(announcements, Date.now());
const changed = timePassed || contentHash(previous) !== contentHash(snapshot) || isOlderThan(previous, 7);
await writeFile(snapshotPath, `${JSON.stringify(snapshot, null, 2)}\n`);
console.log(`${jobs.length - failures.length} of ${jobs.length} sources updated. Content ${changed ? "changed" : "unchanged"}.`);
if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
