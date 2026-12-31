# Working in this repository

Static Astro site, English at `/` and Turkish at `/tr/`. Read `docs/architecture.md` before a structural change.

## Rules

- **Publish only what is approved.** `visibility` in a content record is the allowlist. Never add a product because it exists on GitHub. This repository is public, so do not commit records of private or unannounced work, not even hidden ones.
- **Never invent facts.** Versions, dates, file names and download counts come from `pnpm sync`. Product claims come from the product's own README or documentation. Leave a field out when there is no source.
- **Both languages, always.** Text in content records is `{ "en": …, "tr": … }`. Interface text lives in `src/i18n/en.ts` and `src/i18n/tr.ts` under the same key.
- **No secrets** in source, fixtures or `PUBLIC_` variables.
- **No request to another host** from a page. The security policy blocks it, and a test fails. The one exception is Cloudflare Web Analytics, which is on only where `PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN` is set.
- **Keep it light.** Pages are HTML and CSS. Add a script only for something people do on the page. React runs only in the Kaiwen UI example.
- Use the components in `src/components/ui` and the tokens in `src/styles/tokens.css`. Do not write raw colors in components.
- Internal links go through `href(path, locale)` or `withBase(path)`, because the preview build lives under `/website/`.

## Writing

Plain words, active voice, sentence case. Say what a thing does and what it does not do. No slogans, no arrows after link text, no all-caps labels.

## Social media images

For an announcement, release or milestone image, do not draw one by hand. Write a JSON file and run the tool:

```bash
pnpm social:generate --list
pnpm social:generate path/to/card.json
```

It fills in names, versions, dates, colors and logos from the verified records. Read `docs/social-cards.md` first. Numbers you write yourself need a `source`. Keep files about unannounced work out of this public repository.

## Announcements

One JSON file in `src/content/announcements`, no code. Read `docs/announcements.md`. Do not invent dates, events or plans, and do not commit one for unannounced work.

## Before you finish

```bash
pnpm format && pnpm lint && pnpm check && pnpm test
pnpm build && pnpm verify:dist && pnpm build:samples && pnpm test:e2e
```

Look at changed pages in both themes, both languages, and at 320 and 1440 pixels.
