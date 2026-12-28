import { defaultLocale } from "../config/site.ts";
import { localizePath } from "../i18n/index.ts";
import { absolute } from "../lib/paths.ts";
import { getRoutes } from "../lib/routes.ts";

export async function GET() {
  const urls = (await getRoutes()).flatMap(({ path, locales }) =>
    locales.map((locale) => {
      const alternates = locales.length > 1 ? [...locales.map((item) => [item, item] as const), ["x-default", defaultLocale] as const] : [];
      const links = alternates.map(([code, item]) => `<xhtml:link rel="alternate" hreflang="${code}" href="${absolute(localizePath(path, item))}"/>`).join("");
      return `<url><loc>${absolute(localizePath(path, locale))}</loc>${links}</url>`;
    }),
  );
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`,
    { headers: { "content-type": "application/xml" } },
  );
}
