/** A page for this computer only: every example, plus the automatic image of every page in the last build. */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { root } from "../../scripts/records.ts";
import { site } from "../../src/config/site.ts";
import type { Output } from "./render.ts";

const escape = (text: string) => text.replace(/[&<>"]/g, (character) => `&#${character.charCodeAt(0)};`);

async function pageImages(out: string) {
  const dist = join(root, "dist");
  if (!existsSync(dist)) return [];
  const files = (await readdir(dist, { recursive: true })).filter((file) => file.endsWith("index.html")).sort();
  const pages = await Promise.all(
    files.map(async (file) => {
      const html = await readFile(join(dist, file), "utf8");
      const meta = (name: string) => html.match(new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`))?.[1];
      const image = meta("og:image");
      const path = image && join(dist, new URL(image).pathname);
      // Attribute text from our own build is already escaped.
      return path && existsSync(path)
        ? {
            url: meta("og:url") ?? file,
            title: meta("og:title") ?? "",
            description: meta("og:description") ?? "",
            src: relative(out, path).replaceAll("\\", "/"),
          }
        : undefined;
    }),
  );
  return pages.filter((page) => !!page);
}

export async function writeGallery(outputs: Output[], out: string): Promise<string> {
  const pages = await pageImages(out);
  const images = outputs.filter(({ file }) => file.endsWith(".png"));
  const select = (key: "template" | "format" | "theme" | "locale", label: string, initial = "") => {
    const values = [...new Set(images.map((image) => image[key]))];
    return `<label>${label} <select name="${key}"><option value="">All</option>${values.map((value) => `<option${value === initial ? " selected" : ""}>${value}</option>`).join("")}</select></label>`;
  };
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Social cards</title>
<style>
:root{color-scheme:light dark;--line:light-dark(#dedede,#383838);--muted:light-dark(#5e5e5e,#a3a3a3)}
body{margin:0;padding:24px clamp(16px,3vw,48px) 64px;font:16px/1.5 "Funnel Sans",system-ui,sans-serif;background:light-dark(#fff,#000);color:light-dark(#0f0f0f,#f2f2f2)}
h1,h2{font-weight:600;letter-spacing:-.02em;line-height:1.1}h1{margin:0}h2{margin:64px 0 20px}
form{position:sticky;top:0;z-index:1;display:flex;flex-wrap:wrap;gap:12px 24px;padding:16px 0;background:light-dark(#fff,#000);border-bottom:1px solid var(--line)}
select{font:inherit;margin-left:6px;padding:4px 8px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:32px 24px;align-items:start;margin-top:24px}
figure{margin:0}img{display:block;width:100%;height:auto;outline:1px solid var(--line)}
figcaption{margin-top:8px;font-size:14px;overflow-wrap:anywhere}small{display:block;color:var(--muted);font-size:13px}a{color:inherit}
</style></head><body>
<h1>Social cards</h1>
<form>${select("template", "Template")}${select("format", "Format", "landscape")}${select("theme", "Theme", "light")}${select("locale", "Language", "en")}<output aria-live="polite"></output></form>
<div class="grid" id="cards">${images
    .map(
      ({ file, template, format, theme, locale, width, height }) =>
        `<figure data-template="${template}" data-format="${format}" data-theme="${theme}" data-locale="${locale}"><a href="${escape(file)}"><img loading="lazy" src="${escape(file)}" width="${width}" height="${height}" alt="${template}, ${format}, ${theme}, ${locale}"></a><figcaption>${escape(file)}<small>${width} by ${height}</small></figcaption></figure>`,
    )
    .join("")}</div>
<h2>Automatic images of the pages</h2>
${pages.length === 0 ? "<p>Run <code>pnpm build</code> first, then this command again.</p>" : `<p>What a link to ${escape(new URL(site.url).host)} shows on X, LinkedIn and Discord. ${pages.length} pages from the last build.</p>`}
<div class="grid">${pages.map(({ src, title, description, url }) => `<figure><a href="${src}"><img loading="lazy" src="${src}" width="1200" height="630" alt=""></a><figcaption>${title}<small>${description}</small><small>${url}</small></figcaption></figure>`).join("")}</div>
<script>
const form=document.querySelector("form"),cards=[...document.querySelectorAll("#cards figure")];
const update=()=>{const wanted=[...new FormData(form)];let count=0;for(const card of cards){card.hidden=wanted.some(([key,value])=>value&&card.dataset[key]!==value);count+=!card.hidden}form.querySelector("output").textContent=count+" images"};
form.addEventListener("change",update);update();
</script></body></html>
`;
  await mkdir(out, { recursive: true });
  const path = join(out, "index.html");
  await writeFile(path, html);
  return path;
}
