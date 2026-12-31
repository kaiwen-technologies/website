# Architecture

## How a page is made

```
src/content/*.json ──┐
                     ├─> src/lib/data.ts ─> pages ─> dist ─> GitHub Pages
providers ─> snapshot.json ─┘
```

1. **Content records** describe products and research. A Zod schema checks each one. A mistake stops the build.
2. **`pnpm sync`** asks GitHub, npm, PyPI, crates.io and Hugging Face for facts about published records and writes `src/data/generated/snapshot.json`.
3. **`src/lib/data.ts`** joins the two. It is the only way pages read products, and it drops hidden records.
4. **Astro** renders every page in both languages.
5. **`src/integrations/postbuild.ts`** adds a Content Security Policy to each page and builds the Pagefind search index.

Applications, packages, downloads, open source and the changelog are views of the same product records. Nothing is entered twice.

## Folders

| Folder             | Content                                                                            |
| ------------------ | ---------------------------------------------------------------------------------- |
| `src/content`      | Products, research, announcements, journal articles                                |
| `src/config`       | Site name, contact channels, profiles, navigation, trusted accounts, old addresses |
| `src/i18n`         | Interface text and formatting                                                      |
| `src/schemas`      | Shape of records and of the snapshot                                               |
| `src/integrations` | Provider clients and the post-build step                                           |
| `src/lib`          | Rules without markup: downloads, relations, feeds, SEO, images                     |
| `src/components`   | `ui`, `shared`, `product` and `visuals`                                            |
| `src/client`       | Browser scripts: theme, menu, search, filters, copy, contact                       |
| `src/pages`        | Routes. `[...locale]` is empty for English and `tr` for Turkish                    |
| `scripts`          | Sync, local server, checks, Lighthouse                                             |

## Decisions

**Kaiwen UI is used at build time.** Its tokens and its button and badge styles come from the published packages, but the components are not hydrated. Shipping React for static buttons would cost about 90 kB, compressed. The one real component is the approval request on `/products/ui/`, which loads when it scrolls into view.

**Data is fetched in the workflow, not in the browser.** Visitors do not depend on provider limits or uptime, and no token can leak. A provider that fails keeps its last good entry.

**The snapshot is not committed by automation.** The deploy workflow keeps the last deployed copy in the Actions cache, so no workflow needs write access to the repository. The committed copy is the fallback.

**Announcements follow the clock without a server.** The deploy workflow compares what is active now with what was active at the last deployment, and builds again when they differ. A page that is older than the end of an announcement removes it by itself. See `docs/announcements.md`.

**The security policy is a meta element,** because GitHub Pages cannot send headers. `frame-ancestors` and `X-Frame-Options` are therefore not available.

**Old addresses are small HTML pages** with an immediate refresh and a canonical link, because GitHub Pages cannot send a 301. The list is `src/config/legacy.ts`. The files `app-ads.txt`, `privacy-policy.html`, `delete-data.html` and `kallor-privacy-policy.html` are kept unchanged: published mobile apps point to them.
