import { locales, type Locale } from "../config/site.ts";
import type { UiKey } from "../i18n/index.ts";
import { useTranslations } from "../i18n/index.ts";
import { articleSlug, getArticles, getProducts, getResearch } from "./data.ts";

/** Pages that exist in every language. The sitemap and the social images are built from this list. */
export const staticPages: { path: string; image: string; title: UiKey }[] = [
  { path: "/", image: "home", title: "home.headline" },
  { path: "/products/", image: "products", title: "products.title" },
  { path: "/applications/", image: "applications", title: "applications.title" },
  { path: "/packages/", image: "packages", title: "packages.title" },
  { path: "/downloads/", image: "downloads", title: "downloads.title" },
  { path: "/open-source/", image: "open-source", title: "openSource.title" },
  { path: "/research/", image: "research", title: "research.title" },
  { path: "/changelog/", image: "changelog", title: "changelog.title" },
  { path: "/about/", image: "about", title: "about.title" },
  { path: "/me/", image: "me", title: "me.title" },
  { path: "/contact/", image: "contact", title: "contact.title" },
  { path: "/privacy/", image: "privacy", title: "privacy.title" },
];

export interface Route {
  path: string;
  locales: Locale[];
  image: string;
  title: Partial<Record<Locale, string>>;
  subtitle?: string;
  tone?: string;
}

/** Every indexable page. Hidden records never get here, because the getters drop them. */
export async function getRoutes(): Promise<Route[]> {
  const both = [...locales];
  const translated = (key: UiKey) => Object.fromEntries(locales.map((locale) => [locale, useTranslations(locale)(key)]));
  const routes: Route[] = staticPages.map(({ path, image, title }) => ({ path, image, locales: both, title: translated(title) }));
  for (const product of await getProducts()) {
    routes.push({
      path: `/products/${product.slug}/`,
      image: `product-${product.slug}`,
      locales: both,
      title: product.tagline,
      subtitle: product.name,
      tone: product.tone,
    });
  }
  for (const item of await getResearch()) {
    routes.push({ path: `/research/${item.slug}/`, image: `research-${item.slug}`, locales: both, title: item.title, subtitle: item.name });
  }
  const articles = new Map<string, Route>();
  for (const locale of locales) {
    const list = await getArticles(locale);
    if (list.length > 0) {
      const index = articles.get("") ?? { path: "/journal/", image: "journal", locales: [], title: {} };
      index.locales.push(locale);
      index.title[locale] = useTranslations(locale)("journal.title");
      articles.set("", index);
    }
    for (const article of list) {
      const slug = articleSlug(article);
      const route = articles.get(slug) ?? { path: `/journal/${slug}/`, image: `journal-${slug}`, locales: [], title: {} };
      route.locales.push(locale);
      route.title[locale] = article.data.title;
      articles.set(slug, route);
    }
  }
  return [...routes, ...articles.values()];
}
