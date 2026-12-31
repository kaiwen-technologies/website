# Testing

| Command              | Needs a build | Covers                                                                                                                                                                                                                      |
| -------------------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test`          | no            | Download selection, catalog rules, hidden products, provider answers, retries, fallback data, translations, release note cleaning, security policy, announcement dates and order, social cards in every template and format |
| `pnpm verify:dist`   | yes           | HTML validity, titles, descriptions, canonical and language links, JSON-LD, internal links and anchors, social images, sitemap, feeds, size budgets, leaked credentials                                                     |
| `pnpm build:samples` | no            | Builds the site with `tests/fixtures/announcements` into `dist-samples` and checks it. The browser tests need it                                                                                                            |
| `pnpm test:e2e`      | yes           | Every page at eight sizes and in both themes with axe, search, menu, theme, filters, copy, contact form, old addresses, announcements, no JavaScript. Behavior also runs in Firefox and WebKit                              |
| `pnpm verify:links`  | yes           | External links. npm, LinkedIn and Instagram refuse automated requests, so check those by hand                                                                                                                               |
| `pnpm lighthouse`    | yes           | Fails below 95 for performance and best practices, and below 100 for accessibility and SEO                                                                                                                                  |

The browser tests need `pnpm exec playwright install` once.

Run Lighthouse when the computer is idle. It simulates a slow phone, and other work lowers the performance score. A page below the limit is measured three times; the script prints all values and uses the median.

Budgets for the home page, compressed: 50 kB of JavaScript and 40 kB of CSS.

To test the preview address:

```bash
SITE_BASE=/website/ pnpm exec astro build --outDir dist-preview
SITE_BASE=/website/ DIST=dist-preview pnpm verify:dist
```

Automated tests do not replace a check with a screen reader. Do one after a change to navigation, search or dialogs.
