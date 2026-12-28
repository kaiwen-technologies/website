import rss, { type RSSFeedItem } from "@astrojs/rss";
import { site, type Locale } from "../config/site.ts";
import { localizePath, useTranslations } from "../i18n/index.ts";
import { articleSlug, getArticles, getReleases, getResearch } from "./data.ts";
import { absolute } from "./paths.ts";

type Item = RSSFeedItem & { title: string; description: string; pubDate: Date; link: string };

/** A GUID never changes, also when a title or an address does. Escaping is left to @astrojs/rss. */
const guid = (value: string) => `<guid isPermaLink="false">${value.replaceAll("&", "&amp;").replaceAll("<", "&lt;")}</guid>`;

export async function releaseItems(locale: Locale): Promise<Item[]> {
  const t = useTranslations(locale);
  return (await getReleases()).map(({ product, release, guid: id }) => ({
    title: t("feed.releaseTitle", { product: product.name, version: release.tag }),
    description: t(release.prerelease ? "feed.prereleaseBody" : "feed.releaseBody", { product: product.name, version: release.tag }),
    pubDate: new Date(release.publishedAt),
    link: `${absolute(localizePath(`/products/${product.slug}/`, locale))}#releases`,
    categories: [product.name],
    customData: guid(id),
  }));
}

export async function articleItems(locale: Locale): Promise<Item[]> {
  return (await getArticles(locale)).map((article) => ({
    title: article.data.title,
    description: article.data.description,
    pubDate: article.data.published,
    link: absolute(localizePath(`/journal/${articleSlug(article)}/`, locale)),
    customData: guid(`journal:${article.id}`),
  }));
}

export async function researchItems(locale: Locale): Promise<Item[]> {
  const t = useTranslations(locale);
  return (await getResearch()).map((item) => ({
    title: item.title[locale],
    description: t("feed.researchBody", { title: item.summary[locale] }),
    pubDate: new Date(item.released),
    link: absolute(localizePath(`/research/${item.slug}/`, locale)),
    customData: guid(`research:${item.id}`),
  }));
}

export function feed(options: { locale: Locale; path: string; title: string; description: string; items: Item[] }) {
  const self = absolute(localizePath(options.path, options.locale));
  return rss({
    title: options.title,
    description: options.description,
    site: site.url,
    xmlns: { atom: "http://www.w3.org/2005/Atom" },
    items: options.items.toSorted((a, b) => b.pubDate.getTime() - a.pubDate.getTime()).slice(0, 50),
    customData: `<language>${options.locale}</language><atom:link href="${self}" rel="self" type="application/rss+xml"/>`,
  });
}
