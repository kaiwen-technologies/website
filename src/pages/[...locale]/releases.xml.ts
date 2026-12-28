import type { APIContext } from "astro";
import type { Locale } from "../../config/site.ts";
import { useTranslations } from "../../i18n/index.ts";
import { feed, releaseItems } from "../../lib/feeds.ts";
import { localePaths } from "../../lib/paths.ts";

export const getStaticPaths = localePaths;

export async function GET({ props }: APIContext<{ locale: Locale }>) {
  const { locale } = props;
  const t = useTranslations(locale);
  return feed({ locale, path: "/releases.xml", title: t("feed.releases"), description: t("changelog.description"), items: await releaseItems(locale) });
}
