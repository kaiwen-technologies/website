import { defaultLocale, locales, type Locale } from "../config/site.ts";
import { en } from "./en.ts";
import { tr } from "./tr.ts";

export type UiKey = keyof typeof en;
const dictionaries: Record<Locale, Record<UiKey, string>> = { en, tr };

export type Translate = (key: UiKey, values?: Record<string, string | number>) => string;

export function useTranslations(locale: Locale): Translate {
  return (key, values = {}) => dictionaries[locale][key].replace(/\{(\w+)\}/g, (match, name: string) => String(values[name] ?? match));
}

/** Site-relative path of a page in a language, without the deployment base. */
export function localizePath(path: string, locale: Locale): string {
  return locale === defaultLocale ? path : `/${locale}${path}`;
}

/** Splits `/tr/products/` into its language and the path every language shares. */
export function splitLocale(path: string): { locale: Locale; path: string } {
  const match = path.match(/^\/([a-z]{2})(\/.*)$/);
  const locale = locales.find((item) => item === match?.[1] && item !== defaultLocale);
  return locale ? { locale, path: match![2]! } : { locale: defaultLocale, path };
}

export const formatDate = (date: string | Date, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));

export const formatNumber = (value: number, locale: Locale, options?: Intl.NumberFormatOptions) =>
  new Intl.NumberFormat(locale === "tr" ? "tr-TR" : "en-US", options).format(value);

export const formatSize = (bytes: number, locale: Locale) => `${formatNumber(bytes / 1_000_000, locale, { maximumFractionDigits: 1 })} MB`;
