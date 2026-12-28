import type { Locale } from "../config/site.ts";
import { defaultLocale, locales, site } from "../config/site.ts";
import { localizePath } from "../i18n/index.ts";

/** Adds the deployment base (`/`, or `/website/` in the project preview) to a site path. */
export const withBase = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, "") + path;

export const href = (path: string, locale: Locale) => withBase(localizePath(path, locale));

/** Canonical address. It always uses the production domain, also in a preview build. */
export const absolute = (path: string) => new URL(path, site.url).href;

/** `getStaticPaths` entries for a page that exists in every language. */
export const localePaths = () => locales.map((locale) => ({ params: { locale: locale === defaultLocale ? undefined : locale }, props: { locale } }));
