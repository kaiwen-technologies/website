# Provider data

`pnpm sync` writes `src/data/generated/snapshot.json`. Do not edit that file by hand.

| Provider     | Used for                                           | Access                                |
| ------------ | -------------------------------------------------- | ------------------------------------- |
| GitHub       | License, language, stars, releases, files, SHA-256 | Public API, `GITHUB_TOKEN` optional   |
| npm          | Version, date, license, downloads last month       | Public                                |
| PyPI         | Version, date, license, Python version             | Public. It does not report downloads. |
| crates.io    | Version, date, license                             | Public. No crate is listed yet.       |
| Hugging Face | Update date, license, downloads, likes             | Public                                |

The token goes to `api.github.com` only.

## What is trusted

`src/config/sources.ts` lists the accounts. A repository of another owner is refused. So is a package that does not link to a trusted repository, or an npm package without a trusted maintainer. Release files must be served from the release of the same repository.

Release notes are treated as untrusted text: scripts, images and links that are not HTTPS are removed.

## When something fails

- Each request has a 15 second limit and three attempts, and follows `Retry-After` and GitHub's rate limit headers.
- A source that fails keeps its last good entry. A source that never answered is left out, and the page shows no version instead of a wrong one.
- If every source fails, the snapshot is not touched and the command fails.
- Pages show the date of the oldest entry. After 14 days they say that the data may be out of date.

## Add a provider

Write a client in `src/integrations` that returns the shape in `src/schemas/snapshot.ts`, and add it to `planJobs` in `sync.ts`. Test a good answer, a malformed one and an untrusted owner in `tests/unit/providers.test.ts`.
