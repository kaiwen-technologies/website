import { absolute } from "../lib/paths.ts";

/** The preview under /website/ also carries a noindex tag on every page, because crawlers read robots.txt only at the root of a host. */
export const GET = () =>
  new Response(import.meta.env.BASE_URL === "/" ? `User-agent: *\nAllow: /\n\nSitemap: ${absolute("/sitemap.xml")}\n` : "User-agent: *\nDisallow: /\n");
