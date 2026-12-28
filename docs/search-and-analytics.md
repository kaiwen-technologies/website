# Search Console and analytics

Both need the owner's accounts. Neither is active until the steps below are done.

## Google Search Console

1. Open [Search Console](https://search.google.com/search-console) and add a property of the type **Domain**: `kaiwen.com.tr`. It also covers `ui.` and `quantization.`.
2. Add the TXT record that Google shows to the Cloudflare zone, next to the existing TXT records. Do not replace them.
3. Under Sitemaps, submit `https://kaiwen.com.tr/sitemap.xml`.
4. Use URL inspection for `/` and `/tr/` and request indexing.

Do this after the site answers on the real domain. Google decides when and whether a page is indexed.

Bing: [Webmaster Tools](https://www.bing.com/webmasters) can import the property from Search Console.

## Cloudflare Web Analytics

The site has no analytics until a token is set.

1. Cloudflare dashboard, Analytics and Logs, Web Analytics, Add a site: `kaiwen.com.tr`. Choose the manual installation with a JavaScript snippet. The DNS records are not proxied, so automatic installation does not work.
2. Copy the 32 character `token` from the snippet. It is public, not a secret.
3. Repository Settings, Secrets and variables, Actions, **Variables**: add `PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN`.
4. Run the Deploy workflow.

The build then adds the script, allows Cloudflare in the security policy and changes the privacy notice. A malformed token stops the build. Delete the variable and deploy again to turn it off.

## What the site stores

| Where           | What                       | Why                                                                                        |
| --------------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| Local storage   | `theme`: `light` or `dark` | Remembers the choice in the theme menu. Written only after a choice, removed with "System" |
| Cookies         | nothing                    |                                                                                            |
| Session storage | nothing                    |                                                                                            |
| Other hosts     | nothing                    | Fonts, search and images come from the site itself                                         |

The setting never leaves the browser and is there because the visitor asked for it, so the site shows no cookie banner. Cloudflare Web Analytics does not use cookies either. Whoever adds storage or a request must update this table and the privacy notice.

## Links from other places

Links from our own pages help people and search engines: the repository READMEs, the `homepage` field of the npm packages, `project_urls` on PyPI, the Hugging Face organization, and the GitHub organization profile.
