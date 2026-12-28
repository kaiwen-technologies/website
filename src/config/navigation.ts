import type { UiKey } from "../i18n/index.ts";

export const primaryNavigation: { href: string; label: UiKey }[] = [
  { href: "/products/", label: "nav.products" },
  { href: "/open-source/", label: "nav.openSource" },
  { href: "/research/", label: "nav.research" },
  { href: "/about/", label: "nav.about" },
];

export const footerNavigation: { title: UiKey; links: { href: string; label: UiKey }[] }[] = [
  {
    title: "footer.explore",
    links: [
      { href: "/products/", label: "nav.products" },
      { href: "/applications/", label: "nav.applications" },
      { href: "/packages/", label: "nav.packages" },
      { href: "/research/", label: "nav.research" },
      { href: "/open-source/", label: "nav.openSource" },
    ],
  },
  {
    title: "footer.updates",
    links: [
      { href: "/downloads/", label: "nav.downloads" },
      { href: "/changelog/", label: "nav.changelog" },
      { href: "/rss.xml", label: "nav.rss" },
    ],
  },
  {
    title: "footer.kaiwen",
    links: [
      { href: "/about/", label: "nav.about" },
      { href: "/me/", label: "nav.founder" },
      { href: "/contact/", label: "nav.contact" },
      { href: "/privacy/", label: "nav.privacy" },
    ],
  },
];
