/** Values shared by pages, feeds, scripts and tests. This file must stay free of Astro imports. */
export const site = {
  name: "Kaiwen Technologies",
  shortName: "Kaiwen",
  url: "https://kaiwen.com.tr",
  founder: "Kerem Keskinoğlu",
  xHandle: "@KaiwenTech",
  repository: "https://github.com/kaiwen-technologies/website",
} as const;

export const locales = ["en", "tr"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
