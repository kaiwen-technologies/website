import type { AstroIntegration } from "astro";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { glob } from "node:fs/promises";
import { join } from "node:path";
import * as pagefind from "pagefind";

const analyticsHost = "https://static.cloudflareinsights.com";
const analyticsReport = "https://cloudflareinsights.com";

/** Inline scripts that run. Data blocks such as JSON-LD are not subject to script-src. */
export function inlineScripts(html: string): string[] {
  return [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attributes, body]) => body && !/\bsrc=/.test(attributes!) && !/type="application\/(ld\+)?json"/.test(attributes!))
    .map(([, , body]) => body!);
}

/** GitHub Pages cannot send headers, so the policy is a meta element at the top of the head. */
export function contentSecurityPolicy(html: string): string {
  const hashes = [...new Set(inlineScripts(html).map((body) => `'sha256-${createHash("sha256").update(body).digest("base64")}'`))];
  const analytics = html.includes(`${analyticsHost}/`);
  return [
    "default-src 'self'",
    // Pagefind compiles WebAssembly for the search index.
    ["script-src 'self' 'wasm-unsafe-eval'", ...hashes, ...(analytics ? [analyticsHost] : [])].join(" "),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    `connect-src 'self'${analytics ? ` ${analyticsReport}` : ""}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join("; ");
}

/** After the build: adds the security policy to every generated page and builds the search index. */
export function postbuild(): AstroIntegration {
  return {
    name: "kaiwen-postbuild",
    hooks: {
      "astro:build:done": async ({ dir, logger }) => {
        const output = fileURLToPath(dir);
        let pages = 0;
        for await (const file of glob("**/*.html", { cwd: output })) {
          const path = join(output, file);
          const html = await readFile(path, "utf8");
          if (!html.includes('<meta charset="utf-8">')) continue;
          const policy = `<meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(html)}"><meta name="referrer" content="strict-origin-when-cross-origin">`;
          await writeFile(
            path,
            html.replace('<meta charset="utf-8">', (charset) => charset + policy),
          );
          pages++;
        }
        const { index, errors } = await pagefind.createIndex({});
        if (!index) throw new Error(`Search index: ${errors.join(", ")}`);
        const { page_count: indexed } = await index.addDirectory({ path: output });
        const written = await index.writeFiles({ outputPath: join(output, "pagefind") });
        if (written.errors.length > 0) throw new Error(`Search index: ${written.errors.join(", ")}`);
        await pagefind.close();
        logger.info(`Security policy on ${pages} pages, ${indexed} pages in the search index.`);
      },
    },
  };
}
