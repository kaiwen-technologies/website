# Search Console and analytics

Both use the owner's accounts and were set up in December 2026.

## Google Search Console

1. Open [Search Console](https://search.google.com/search-console) and add a property of the type **Domain**: `kaiwen.com.tr`. It also covers `ui.` and `quantization.`.
2. Add the TXT record that Google shows to the Cloudflare zone, next to the existing TXT records. Do not replace them.
3. Under Sitemaps, submit `https://kaiwen.com.tr/sitemap.xml`.
4. Use URL inspection for `/` and `/tr/` and request indexing.

Do this after the site answers on the real domain. Google decides when and whether a page is indexed.

Bing: [Webmaster Tools](https://www.bing.com/webmasters) can import the property from Search Console.

## Cloudflare Web Analytics

The site counts visits with [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/). The site token is the Actions variable `PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN` (repository Settings, Secrets and variables, Actions, **Variables**). It is public, not a secret.

With the token, the build adds the script to every page (`src/components/shared/Analytics.astro`), allows Cloudflare in the security policy and changes the privacy notice. A malformed token stops the build. `pnpm verify:dist` checks that each page has the script exactly once, or not at all. `pnpm dev`, a build without the variable and the preview address never have it.

- **Turn it off:** delete the variable and run the Deploy workflow. All three changes go away.
- **Use another site token:** in the Cloudflare dashboard open Web Analytics, copy the 32 character `token` from the JavaScript snippet, change the variable and deploy.

Do not turn on the automatic setup in Cloudflare as well: a page may have only one of these scripts. The older static files in `public/`, such as the app privacy notices, are not counted. Ad blockers often block the script, so real numbers are higher.

## What the site stores

| Where           | What                                  | Why                                                                                                              |
| --------------- | ------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Local storage   | `theme`: `light` or `dark`            | Remembers the choice in the theme menu. Written only after a choice, removed with "System"                       |
| Cookies         | nothing                               |                                                                                                                  |
| Session storage | nothing                               |                                                                                                                  |
| Other hosts     | page address, referrer, loading times | Sent to Cloudflare Web Analytics, as the privacy notice says. Fonts, search and images come from the site itself |

The setting never leaves the browser and is there because the visitor asked for it, so the site shows no cookie banner. The Cloudflare script sets no cookies and stores nothing. Whoever adds storage or a request must update this table and the privacy notice.

## Links from other places

Links from our own pages help people and search engines: the repository READMEs, the `homepage` field of the npm packages, `project_urls` on PyPI, the Hugging Face organization, and the GitHub organization profile.
