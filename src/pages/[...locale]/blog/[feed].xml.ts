import type { APIContext } from "astro";
import type { Locale } from "../../../config/site.ts";
import { useTranslations } from "../../../i18n/index.ts";
import { articleItems, feed } from "../../../lib/feeds.ts";
import { getArticles } from "../../../lib/data.ts";
import { localePaths } from "../../../lib/paths.ts";

/** /blog/rss.xml exists only in languages that have a published article. */
export async function getStaticPaths() {
  const entries = await Promise.all(localePaths().map(async (entry) => ({ entry, count: (await getArticles(entry.props.locale)).length })));
  return entries.filter(({ count }) => count > 0).map(({ entry }) => ({ params: { ...entry.params, feed: "rss" }, props: entry.props }));
}

export async function GET({ props }: APIContext<{ locale: Locale }>) {
  const { locale } = props;
  const t = useTranslations(locale);
  return feed({ locale, path: "/blog/rss.xml", title: t("feed.journal"), description: t("journal.description"), items: await articleItems(locale) });
}
