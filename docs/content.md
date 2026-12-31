# Change content

Run `pnpm dev` while you edit. A mistake in a record is reported with the file and field.

## Add a product

1. Create `src/content/products/<id>.json`. The file name must equal `id`. Copy a similar record: `kaiwen-notify.json` for an application, `kaiwen-gateway.json` for a package.
2. Fill in the fields. `src/schemas/product.ts` documents them. The important ones:
   - `slug`: the address, `/products/<slug>/`. Do not change it later, or add the old one to `src/config/legacy.ts`.
   - `visibility`: `published` or `hidden`.
   - `lifecycle`: only when the project itself states it. Leave it out otherwise.
   - `tone`: `blue`, `green`, `purple`, `orange`, `graphite` or `silver`.
   - `featured`, `order`: whether and where it appears on the home page.
   - `related`: other products by `id`, with a short reason. Without it, products in the same category are suggested.
3. Run `pnpm sync`, then look at the page in both languages.

The product then appears by itself on the product list, the open source page, the sitemap, the search index, the feeds and in a social image. Without a `visual`, the panel shows the logo or the Kaiwen mark. To draw one, add a component to `src/components/visuals`, its name to `visual` in the schema, and a line to `ProductVisual.astro`.

The repository owner must be listed in `src/config/sources.ts`.

## Hide a product

Set `"visibility": "hidden"`. It disappears from every page, feed and generated file, and no provider is asked about it.

This repository is public. A hidden record can still be read on GitHub, so do not commit one for work that is confidential.

## Add a package

Add an entry to `packages` in the product record:

```json
{
  "registry": "npm",
  "name": "@kaiwen-ui/web",
  "install": "npm install @kaiwen-ui/web",
  "role": { "en": "React components", "tr": "React bileşenleri" }
}
```

`registry` is `npm`, `pypi` or `crates`. Write `{version}` in `install` to pin the verified version. The first package is the main one. Its metadata must link to a repository of a trusted owner, otherwise the sync refuses it.

## Add an application or another release file

Add a rule to `releases.assets`:

```json
{ "platform": "windows", "arch": "x64", "kind": "exe", "pattern": "^Kaiwen\\.Notify_.+_x64-setup\\.exe$" }
```

- `pattern` is a regular expression for the whole file name. If it matches two files of one release, neither is offered.
- `kind` is `exe`, `msi`, `zip`, `dmg`, `appimage` or `deb`. Signatures, checksums and source archives are never offered.
- Pre-releases are offered only with `"allowPrereleaseDownloads": true`.
- Write in `installNote` when an installer is not signed.

A product with at least one rule appears under Applications and Downloads.

## Add a model or another research result

Create `src/content/research/<id>.json`, using `bilge-9b-gguf.json` as an example. `huggingface.id` connects download counts. `measurements` draws the chart and the table: copy the numbers from the published source and link it. State the original author and license in `attribution` and `license`.

## Write an article

Create `src/content/journal/en/<slug>.md`, and `src/content/journal/tr/<slug>.md` for the Turkish version:

```markdown
---
title: How we test agents
description: One or two sentences for lists and search results.
published: 2027-01-15
---

Text.
```

`draft: true` or a future date keeps it out of the build. A future date is not published by itself; the next deployment does it. The journal, its menu entry and `/blog/rss.xml` appear in a language with its first article.

## Announce something

See [Announcements](announcements.md).

## Translate

- Interface text: the same key in `src/i18n/en.ts` and `src/i18n/tr.ts`. The type check fails when one is missing.
- Content records: `en` and `tr` next to each other.
- Privacy notice: both versions are in `src/pages/[...locale]/privacy.astro`. Change the date there too.

## Change contact details and profiles

All of them are in `src/config/contact.ts`.

- **Email channel:** edit `channels`. The contact page and its form follow.
- **Social profile:** add to `profiles`. `organization` shows it in the footer, `founder` on `/me/`. Open the address first and check that it is really ours. It also enters the structured data that search engines read.
- **Phone:** set `businessPhone` after the number is approved for publication.
- **CV:** put the PDF in `public/` and set `curriculumVitae`.

The founder's projects, experience and skills are in `src/config/founder.ts`, the principles in `src/config/principles.ts`.
