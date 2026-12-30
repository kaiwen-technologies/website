/** Requests every external link once. Run by hand and once a week, because other sites can fail without our doing. */
import { glob, readFile } from "node:fs/promises";

/** These answer automated requests with an error although the page exists for visitors. */
const unreliable = new Set(["www.npmjs.com", "www.linkedin.com", "www.instagram.com"]);

const links = new Map<string, string>();
for await (const file of glob("dist/**/*.html")) {
  const html = await readFile(file, "utf8");
  // Links inside release notes belong to the project that wrote them.
  for (const [, url] of html.replace(/<div class="[^"]*\bnotes\b[\s\S]*?<\/details>/g, "").matchAll(/<a\b[^>]*?\shref="(https:[^"#]+)/g))
    links.set(url!.replaceAll("&amp;", "&"), file);
}

const request = (url: string, method: string) =>
  fetch(url, { method, redirect: "follow", signal: AbortSignal.timeout(15_000), headers: { "user-agent": "Mozilla/5.0 (compatible; website-link-check)" } });
const failures: string[] = [];
const skipped: string[] = [];
const queue = [...links];
await Promise.all(
  Array.from({ length: 8 }, async () => {
    for (let next = queue.pop(); next; next = queue.pop()) {
      const [url, file] = next;
      let status: number | string = "no answer";
      for (const method of ["HEAD", "GET"]) {
        try {
          const response = await request(url, method);
          status = response.status;
          await response.body?.cancel();
        } catch (error) {
          status = error instanceof Error ? error.message : String(error);
        }
        if (typeof status === "number" && status < 400) break;
      }
      if (typeof status === "number" && status < 400) continue;
      (unreliable.has(new URL(url).host) ? skipped : failures).push(`${status} ${url} (${file})`);
    }
  }),
);
console.log(`${links.size} links, ${failures.length} broken, ${skipped.length} not verifiable.`);
for (const line of skipped) console.log(`Not verifiable: ${line}`);
if (failures.length > 0) {
  console.error(failures.join("\n"));
  process.exit(1);
}
