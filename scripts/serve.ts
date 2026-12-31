import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, normalize, resolve, sep } from "node:path";
import { createGzip } from "node:zlib";

/**
 * Serves dist the way GitHub Pages does: gzip, a redirect to the trailing slash and 404.html for missing pages.
 * Usage: node scripts/serve.ts [--port 4321] [--base /website/] [--dir dist]
 */
const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};
const compressed = new Set([".html", ".css", ".js", ".json", ".xml", ".txt", ".svg", ".wasm"]);

export function serve({ port, base = "/", directory = "dist" }: { port: number; base?: string; directory?: string }) {
  const root = resolve(directory);
  const isFile = async (path: string) => (await stat(path).catch(() => null))?.isFile() ?? false;

  const server = createServer(async (request, response) => {
    const { pathname } = new URL(request.url ?? "/", "http://localhost");
    const send = (path: string, status: number) => {
      const extension = extname(path);
      const gzip = compressed.has(extension) && (request.headers["accept-encoding"] ?? "").includes("gzip");
      response.writeHead(status, {
        "content-type": types[extension] ?? "application/octet-stream",
        "cache-control": "max-age=600",
        ...(gzip && { "content-encoding": "gzip" }),
      });
      if (request.method === "HEAD") return void response.end();
      const file = createReadStream(path).on("error", () => response.destroy());
      if (gzip) file.pipe(createGzip()).pipe(response);
      else file.pipe(response);
    };
    const missing = () => send(join(root, "404.html"), 404);

    if (!pathname.startsWith(base)) return missing();
    let relative: string;
    try {
      relative = normalize(decodeURIComponent(pathname.slice(base.length)));
    } catch {
      return missing();
    }
    const path = join(root, relative);
    if (path !== root && !path.startsWith(root + sep)) return missing();
    if (await isFile(path)) return send(path, 200);
    if (await isFile(join(path, "index.html"))) {
      if (pathname.endsWith("/")) return send(join(path, "index.html"), 200);
      response.writeHead(301, { location: `${pathname}/` });
      return void response.end();
    }
    missing();
  });
  return new Promise<typeof server>((ready) => server.listen(port, "127.0.0.1", () => ready(server)));
}

if (import.meta.main) {
  const option = (name: string, fallback: string) => {
    const index = process.argv.indexOf(`--${name}`);
    return index === -1 ? fallback : (process.argv[index + 1] ?? fallback);
  };
  const port = Number(option("port", "4321"));
  const base = option("base", "/");
  await serve({ port, base, directory: option("dir", "dist") });
  console.log(`http://127.0.0.1:${port}${base}`);
}
