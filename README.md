# kaiwen.com.tr

The official website of [Kaiwen Technologies](https://github.com/kaiwen-technologies): products, applications, packages, research and release history, in English and Turkish.

It is a static [Astro](https://astro.build) site on GitHub Pages. Versions, release files and package data come from GitHub, npm, PyPI and Hugging Face at build time. Pages work without JavaScript, and nothing is loaded from other hosts except the visitor statistics of Cloudflare, which set no cookies.

## Work on it

You need [pnpm](https://pnpm.io) 11. It downloads the right Node version by itself.

```bash
pnpm install
pnpm dev        # http://localhost:4321
```

Search only works in a finished build:

```bash
pnpm build
pnpm preview
```

| Command                       | What it does                                             |
| ----------------------------- | -------------------------------------------------------- |
| `pnpm sync`                   | Refreshes versions and releases from the providers       |
| `pnpm check`, `pnpm lint`     | Types and code rules                                     |
| `pnpm format`                 | Formats every file                                       |
| `pnpm test`                   | Unit tests                                               |
| `pnpm verify:dist`            | Checks links, metadata, feeds and size budgets in `dist` |
| `pnpm build:samples`          | Builds sample announcements for the browser tests        |
| `pnpm test:e2e`               | Browser and accessibility tests against both builds      |
| `pnpm verify:links`           | Requests every external link                             |
| `pnpm lighthouse [--desktop]` | Lighthouse scores for the main pages                     |
| `pnpm social:generate`        | Makes images for social media posts from a JSON file     |

## Documentation

- [Architecture](docs/architecture.md)
- [Change content](docs/content.md): products, packages, applications, models, articles, translations, contact details
- [Announcements](docs/announcements.md): create, schedule and end them
- [Design system](docs/design-system.md)
- [Provider data](docs/integrations.md)
- [Social media images](docs/social-cards.md)
- [Testing](docs/testing.md)
- [Deployment and DNS](docs/deployment.md)
- [Search Console and analytics](docs/search-and-analytics.md)

Contributors and coding agents should read [AGENTS.md](AGENTS.md) first.
