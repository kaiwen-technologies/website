# Deployment and DNS

`.github/workflows/deploy.yml` builds and deploys to GitHub Pages:

- on every push to `main`,
- every six hours, when a release or package version changed, or when the data is a week old,
- by hand: Actions, Deploy, Run workflow.

A failed check stops the deployment and the current site stays online. GitHub turns off scheduled workflows after 60 days without a commit; one click on the Actions page turns them on again.

## First deployment

**1. Turn on Pages.** Repository Settings, Pages, Source: **GitHub Actions**. Do not enter a custom domain yet.

**2. Preview.** Settings, Secrets and variables, Actions, Variables: add `SITE_BASE` with the value `/website/`. Run the Deploy workflow and open <https://kaiwen-technologies.github.io/website/>. The preview tells search engines not to index it.

**3. Verify the domain** so that nobody else can claim it: organization Settings, Pages, Add a domain, `kaiwen.com.tr`. Add the TXT record that GitHub shows.

**4. Switch to the real domain.** Do these together:

1. Delete the variable `SITE_BASE`.
2. Repository Settings, Pages, Custom domain: `kaiwen.com.tr`. No `CNAME` file is needed with a workflow deployment.
3. Change the DNS records below.
4. Run the Deploy workflow.
5. When GitHub reports that the certificate is ready, turn on **Enforce HTTPS**. This can take up to 24 hours.

## DNS records

The zone is on Cloudflare. On 28 December 2026 `kaiwen.com.tr` and `www` pointed to a server at `167.233.171.109` that did not answer over HTTPS. Change **only** these two names:

| Type  | Name  | Value                           | Proxy    |
| ----- | ----- | ------------------------------- | -------- |
| A     | `@`   | `185.199.108.153`               | DNS only |
| A     | `@`   | `185.199.109.153`               | DNS only |
| A     | `@`   | `185.199.110.153`               | DNS only |
| A     | `@`   | `185.199.111.153`               | DNS only |
| AAAA  | `@`   | `2606:50c0:8000::153`           | DNS only |
| AAAA  | `@`   | `2606:50c0:8001::153`           | DNS only |
| AAAA  | `@`   | `2606:50c0:8002::153`           | DNS only |
| AAAA  | `@`   | `2606:50c0:8003::153`           | DNS only |
| CNAME | `www` | `kaiwen-technologies.github.io` | DNS only |

Remove the old A records of `@` and `www`. Compare the addresses with [GitHub's documentation](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) before you save them. Keep the proxy off, at least until the certificate is issued.

**Do not touch** the MX records, the SPF, DKIM, DMARC and `brevo-code` TXT records, or the `ui` and `quantization` names. Mail and the documentation sites depend on them. Export the zone first (DNS, Records, Export).

## Check the result

```bash
curl -I https://kaiwen.com.tr/                  # 200
curl -I http://kaiwen.com.tr/                   # 301 to https
curl -I https://www.kaiwen.com.tr/              # 301 to kaiwen.com.tr
curl -s https://kaiwen.com.tr/robots.txt        # names the sitemap
curl -I https://kaiwen.com.tr/app-ads.txt       # 200
curl -I https://ui.kaiwen.com.tr/               # 200, unchanged
```

Send a test mail to each address on the contact page as well.

## Go back

Revert the commit on `main`, or open an earlier successful Deploy run and choose Re-run all jobs. To leave GitHub Pages, restore the exported DNS records.
