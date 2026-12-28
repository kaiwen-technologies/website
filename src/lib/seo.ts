import { profiles } from "../config/contact.ts";
import { site, type Locale } from "../config/site.ts";
import { localizePath } from "../i18n/index.ts";
import { absolute } from "./paths.ts";

export interface Crumb {
  label: string;
  path: string;
}
type Json = Record<string, unknown>;

const organizationId = `${site.url}/#organization`;
export const personId = `${site.url}/me/#person`;
const sameAs = (scope: "organization" | "founder") => profiles.filter((profile) => profile.scope === scope).map((profile) => profile.url);

export const organization = (): Json => ({
  "@type": "Organization",
  "@id": organizationId,
  name: site.name,
  alternateName: site.shortName,
  url: `${site.url}/`,
  logo: absolute("/logo.png"),
  founder: { "@id": personId, "@type": "Person", name: site.founder },
  sameAs: sameAs("organization"),
});

export const website = (locale: Locale): Json => ({
  "@type": "WebSite",
  "@id": `${site.url}/#website`,
  url: `${site.url}/`,
  name: site.name,
  inLanguage: locale,
  publisher: { "@id": organizationId },
});

export const person = (role: string): Json => ({
  "@type": "Person",
  "@id": personId,
  name: site.founder,
  url: absolute("/me/"),
  jobTitle: role,
  affiliation: { "@id": organizationId },
  sameAs: sameAs("founder"),
});

export const breadcrumbList = (items: Crumb[], locale: Locale): Json => ({
  "@type": "BreadcrumbList",
  itemListElement: items.map((item, index) => ({
    "@type": "ListItem",
    position: index + 1,
    name: item.label,
    item: absolute(localizePath(item.path, locale)),
  })),
});

/** Escapes `<` so a value can never close the surrounding script element. */
export const serializeJsonLd = (graph: Json[]) => JSON.stringify({ "@context": "https://schema.org", "@graph": graph }).replaceAll("<", "\\u003c");
