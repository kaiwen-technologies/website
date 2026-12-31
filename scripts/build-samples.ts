/** Builds the site with the sample announcements into dist-samples, for the browser tests. It is never deployed. */
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { root } from "./records.ts";

const env = { ...process.env, ANNOUNCEMENTS_DIR: "tests/fixtures/announcements", DIST: "dist-samples" };
for (const script of [[join(root, "node_modules/astro/bin/astro.mjs"), "build", "--outDir", "dist-samples"], ["scripts/verify-dist.ts"]]) {
  const { status } = spawnSync(process.execPath, script, { cwd: root, env, stdio: "inherit" });
  if (status !== 0) process.exit(status ?? 1);
}
