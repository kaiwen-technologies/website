/** Checks the finished build: metadata, internal links, feeds, sitemap, size budgets and leaks. */
import { XMLParser, XMLValidator } from "fast-xml-parser";
import { existsSync } from "node:fs";
import { glob, readFile } from "node:fs/promises";
import { HtmlValidate } from "html-validate";
import { join, posix, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import sharp from "sharp";
import { readAnalyticsToken } from "../src/config/analytics.ts";
import { site } from "../src/config/site.ts";
import { buildTime, isVisible } from "../src/lib/announcements.ts";
import { snapshotSchema } from "../src/schemas/snapshot.ts";
import { loadAnnouncements, loadRecords, snapshotPath } from "./records.ts";

const root = resolve(process.env.DIST ?? "dist");
const base = process.env.SITE_BASE || "/";
const problems: string[] = [];
const check = (condition: unknown, message: string) => void (condition || problems.push(message));

const files = new Set<string>();
for await (const file of glob("**/*", { cwd: root, withFileTypes: true }))
  if (file.isFile()) files.add(posix.join(relative(root, file.parentPath).replaceAll("\\", "/"), file.name));
const read = (file: string) => readFile(join(root, file), "utf8");
const decode = (text: string) =>
  text.replaceAll("&amp;", "&").replaceAll("&#38;", "&").replaceAll("&quot;", '"').replaceAll("&#39;", "'").replaceAll("&lt;", "<").replaceAll("&gt;", ">");
const attribute = (html: string, pattern: RegExp) => {
  const value = html.match(pattern)?.[1];
  return value === undefined ? undefined : decode(value);
};

// The build reads these files as well. The first value wins, and one that is already set stays.
for (const file of [".env.production.local", ".env.production", ".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);
/** Statistics run on the real address only, and only with a token. */
const analyticsToken = base === "/" ? readAnalyticsToken(process.env.PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN) : null;

/** Built pages carry the security policy. Redirects and the older static files do not. */
const pages = new Map<string, string>();
const redirects = new Map<string, string>();
for (const file of files) {
  if (!file.endsWith(".html")) continue;
  const html = await read(file);
  if (html.includes("Content-Security-Policy")) pages.set(file, html);
  else if (html.includes('http-equiv="refresh"')) redirects.set(file, html);
}
const urlOf = (file: string) => `/${file.replace(/index\.html$/, "")}`;
const fileOf = (path: string) => (path.endsWith("/") ? `${path.slice(1)}index.html` : path.slice(1));

const validator = new HtmlValidate({
  extends: ["html-validate:recommended"],
  rules: {
    "long-title": "off",
    "no-inline-style": "off",
    "attribute-boolean-style": "off",
    "attribute-empty-style": "off",
    "no-trailing-whitespace": "off",
    "void-style": "off",
    "doctype-style": "off",
    "no-raw-characters": "off",
    "require-sri": "off",
    "tel-non-breaking": "off",
    "svg-focusable": "off",
    "prefer-native-element": "off",
    // Markup made by Kaiwen UI and by Astro islands.
    "no-dup-class": "off",
    "no-implicit-button-type": "off",
    "element-permitted-content": "off",
    // The filter form reacts to each change and only appears with JavaScript.
    "wcag/h32": "off",
    "valid-id": ["error", { relaxed: true }],
  },
});

const titles = new Map<string, string>();
const anchors = new Map([...pages].map(([file, html]) => [file, new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(([, id]) => id!))]));
const external = new Set<string>();

for (const [file, html] of pages) {
  const url = urlOf(file);
  // A name such as the founder's is the same in both languages.
  const language = url.startsWith("/tr/") ? "tr " : "en ";
  const title = attribute(html, /<title>([^<]+)<\/title>/);
  const description = attribute(html, /<meta name="description" content="([^"]*)"/);
  check(title, `${url}: no title`);
  if (title) {
    check(!titles.has(language + title), `${url}: title "${title}" is also used by ${titles.get(language + title)}`);
    titles.set(language + title, url);
  }
  check(description && description.length >= 20 && description.length <= 200, `${url}: description has ${description?.length ?? 0} characters`);
  check((html.match(/<h1[\s>]/g) ?? []).length === 1, `${url}: needs exactly one h1`);
  check(/<html[^>]* lang="(en|tr)"/.test(html), `${url}: no language`);
  for (const [, data] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      check(JSON.parse(data!)["@context"] === "https://schema.org", `${url}: JSON-LD without a context`);
    } catch {
      problems.push(`${url}: broken JSON-LD`);
    }
  }
  // Exactly one beacon with its token, or none at all. The policy must then allow it, or stay closed.
  const beacons = [...html.matchAll(/<script\b[^>]*cloudflareinsights[^>]*>/g)].map(([tag]) => decode(tag));
  check(beacons.length === (analyticsToken ? 1 : 0), `${url}: ${beacons.length} analytics scripts`);
  if (analyticsToken)
    check(beacons[0]?.includes('type="module"') && beacons[0].includes(`data-cf-beacon="{"token":"${analyticsToken}"}"`), `${url}: analytics script changed`);
  check(/<meta http-equiv="Content-Security-Policy" content="[^"]*cloudflareinsights/.test(html) === !!analyticsToken, `${url}: wrong policy for analytics`);
  if (file !== "404.html") {
    check(attribute(html, /<link rel="canonical" href="([^"]+)"/) === site.url + url, `${url}: wrong canonical`);
    // An article may exist in one language only. Alternates must then be absent, never point at a missing page.
    const shared = url.replace(/^\/tr\//, "/");
    const translated = pages.has(fileOf(shared)) && pages.has(fileOf(`/tr${shared}`));
    const alternates = Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map(([, code, link]) => [code, link]));
    const expected = translated ? { en: site.url + shared, tr: `${site.url}/tr${shared}`, "x-default": site.url + shared } : {};
    check(JSON.stringify(alternates) === JSON.stringify(expected), `${url}: wrong hreflang ${JSON.stringify(alternates)}`);
    for (const property of ["og:type", "og:site_name", "og:title", "og:description", "og:url", "og:locale", "og:image:alt"])
      check(attribute(html, new RegExp(`<meta property="${property}" content="([^"]+)"`)), `${url}: no ${property}`);
    check(attribute(html, /<meta property="og:url" content="([^"]+)"/) === site.url + url, `${url}: wrong og:url`);
    check(html.includes('<meta name="twitter:card" content="summary_large_image"'), `${url}: no X card`);
    const image = attribute(html, /<meta property="og:image" content="([^"]+)"/)
      ?.replace(site.url, "")
      .slice(1);
    if (!image || !files.has(image)) problems.push(`${url}: social image ${image} does not exist`);
    else {
      const { width, height, format } = await sharp(join(root, image)).metadata();
      check(width === 1200 && height === 630 && format === "png", `${image}: ${width}x${height} ${format}`);
    }
    check(!/<meta name="robots" content="[^"]*noindex/.test(html) || base !== "/", `${url}: is not indexable`);
  } else check(/noindex/.test(html), "404: must not be indexed");

  for (const [, raw] of html.matchAll(/<a\b[^>]*?\shref="([^"]*)"/g)) {
    const link = decode(raw!);
    if (link.startsWith("mailto:") || link.startsWith("tel:")) continue;
    if (/^https?:/.test(link)) {
      check(link.startsWith("https:"), `${url}: insecure link ${link}`);
      external.add(link);
      continue;
    }
    if (link.startsWith("#")) {
      check(link === "#" || anchors.get(file)!.has(link.slice(1)), `${url}: no target for ${link}`);
      continue;
    }
    if (!link.startsWith(base)) {
      problems.push(`${url}: ${link} is outside ${base}`);
      continue;
    }
    const [path, hash] = `/${link.slice(base.length)}`.split("#") as [string, string?];
    const target = fileOf(path.split("?")[0]!);
    if (!files.has(target)) problems.push(`${url}: broken link ${link}`);
    else if (hash) check(anchors.get(target)?.has(hash), `${url}: ${link} has no such section`);
  }
  for (const [, raw] of html.matchAll(/<(?:img|script|link|source|use|image)\b[^>]*?\s(?:src|href)="(\/[^"]*)"/g)) {
    const path = raw!.startsWith(base) ? raw!.slice(base.length) : null;
    check(path !== null && files.has(fileOf(`/${path}`)), `${url}: missing file ${raw}`);
  }
  const report = validator.validateStringSync(html, file);
  for (const message of report.results.flatMap((result) => result.messages))
    if (message.severity === 2) problems.push(`${url}: ${message.ruleId} at ${message.line}:${message.column}: ${message.message} ${message.selector ?? ""}`);
}
for (const [file, html] of redirects) {
  const target = attribute(html, /url=([^"]+)"/);
  check(target?.startsWith(base) && files.has(fileOf(`/${target.slice(base.length)}`)), `${urlOf(file)}: redirects to missing ${target}`);
}

// Sitemap and robots
const parser = new XMLParser({ ignoreAttributes: false, processEntities: true });
const parse = async (file: string) => {
  const text = await read(file);
  const valid = XMLValidator.validate(text);
  if (valid !== true) problems.push(`${file}: ${valid.err.msg} on line ${valid.err.line}`);
  return parser.parse(text);
};
const listed = new Set<string>(((await parse("sitemap.xml")).urlset.url as { loc: string }[]).map(({ loc }) => loc.replace(site.url, "")));
for (const file of pages.keys()) if (file !== "404.html") check(listed.has(urlOf(file)), `${urlOf(file)} is missing from the sitemap`);
for (const path of listed) check(pages.has(fileOf(path)), `sitemap lists missing ${path}`);
check((await read("robots.txt")).includes(base === "/" ? `Sitemap: ${site.url}/sitemap.xml` : "Disallow: /"), "robots.txt: wrong content");

// Feeds
let feedCount = 0;
for (const file of [...files].filter((name) => /(^|\/)(rss|releases)\.xml$/.test(name))) {
  feedCount++;
  const { rss } = await parse(file);
  const items = [rss.channel.item ?? []].flat() as { title: string; link: string; guid: { "#text": string }; pubDate: string; description: string }[];
  check(rss.channel["atom:link"]["@_href"] === `${site.url}/${file}`, `${file}: wrong self link`);
  check(items.length > 0, `${file}: empty feed`);
  check(new Set(items.map((item) => item.guid["#text"])).size === items.length, `${file}: repeated guid`);
  const dates = items.map((item) => Date.parse(item.pubDate));
  check(
    dates.every((date, index) => !Number.isNaN(date) && (index === 0 || date <= dates[index - 1]!)),
    `${file}: wrong dates or order`,
  );
  for (const item of items)
    check(item.title && item.description && files.has(fileOf(new URL(item.link).pathname)), `${file}: "${item.title}" links to ${item.link}`);
}
check(feedCount >= 4, "feeds are missing");

// Content that must not be published
const { products, research } = await loadRecords();
const hidden = [...products, ...research].filter((item) => item.visibility === "hidden");
// The build is a few minutes old, so an entry that ended in the last hour may still be there. The page hides it by itself.
const now = buildTime();
const unseen = (await loadAnnouncements()).filter((item) => !isVisible(item, now) && !isVisible(item, now - 3_600_000));
for (const [file, html] of pages)
  for (const { id } of unseen) check(!html.includes(`data-announcement="${id}"`), `${urlOf(file)}: shows announcement "${id}", which is not active`);
const secret =
  /(gh[pousr]_[A-Za-z0-9]{30,}|github_pat_\w{20,}|npm_[A-Za-z0-9]{30,}|hf_[A-Za-z0-9]{30,}|AIza[\w-]{30,}|sk-[A-Za-z0-9_-]{24,}|-----BEGIN [A-Z ]*PRIVATE KEY)/;
for (const file of files) {
  if (!/\.(html|js|json|xml|txt|css|svg)$/.test(file)) continue;
  const text = await read(file);
  check(!secret.test(text), `${file}: contains something that looks like a credential`);
  for (const item of hidden) check(!text.includes("name" in item ? item.name : ""), `${file}: mentions a hidden record`);
}
snapshotSchema.parse(JSON.parse(await readFile(snapshotPath, "utf8")));

// Size budgets, compressed
const size = async (file: string) => gzipSync(await readFile(join(root, file))).length;
const total = async (html: string, pattern: RegExp) => {
  let sum = 0;
  for (const [, path] of html.matchAll(pattern)) sum += await size(path!.slice(base.length));
  return sum;
};
const home = pages.get("index.html")!;
const sizes = {
  html: gzipSync(home).length,
  css: await total(home, /<link rel="stylesheet" href="([^"]+)"/g),
  js: await total(home, /<script[^>]* src="(\/[^"]+)"/g),
};
check(sizes.js <= 50_000, `home: ${sizes.js} bytes of script`);
check(sizes.css <= 40_000, `home: ${sizes.css} bytes of CSS`);

console.log(`${pages.size} pages, ${redirects.size} redirects, ${listed.size} sitemap entries, ${feedCount} feeds, ${external.size} external links.`);
console.log(`Home, gzip: HTML ${(sizes.html / 1000).toFixed(1)} kB, CSS ${(sizes.css / 1000).toFixed(1)} kB, JavaScript ${(sizes.js / 1000).toFixed(1)} kB.`);
if (problems.length > 0) {
  const unique = [...new Set(problems)];
  console.error(`${unique.length} problems:\n${unique.slice(0, 80).join("\n")}`);
  process.exit(1);
}
console.log("The build is consistent.");
