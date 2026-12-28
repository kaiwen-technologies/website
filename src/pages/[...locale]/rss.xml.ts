import type { APIContext } from "astro";
import type { Locale } from "../../config/site.ts";
import { useTranslations } from "../../i18n/index.ts";
import { articleItems, feed, releaseItems, researchItems } from "../../lib/feeds.ts";
import { localePaths } from "../../lib/paths.ts";

export const getStaticPaths = localePaths;

export async function GET({ props }: APIContext<{ locale: Locale }>) {
  const { locale } = props;
  const t = useTranslations(locale);
  const items = (await Promise.all([releaseItems(locale), articleItems(locale), researchItems(locale)])).flat();
  return feed({ locale, path: "/rss.xml", title: t("feed.all"), description: t("home.description"), items });
}
