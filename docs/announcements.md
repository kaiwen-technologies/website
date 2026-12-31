# Announcements

One JSON file in `src/content/announcements` is one announcement. Adding, scheduling or removing one never needs a code change. A mistake stops the build and names the file and field.

This repository is public. A draft or a future announcement does not appear on the site, but anyone can read its file on GitHub. Commit it only when that is acceptable. Do not announce dates, plans or results that are not decided.

## Create one

Create `src/content/announcements/<id>.json`. The file name must equal `id`.

```json
{
  "id": "ui-example",
  "type": "product",
  "status": "scheduled",
  "placement": "home-updates",
  "priority": 10,
  "title": { "en": "Example title", "tr": "Örnek başlık" },
  "description": { "en": "One or two sentences.", "tr": "Bir iki cümle." },
  "reference": { "product": "kaiwen-ui" },
  "startAt": "2027-03-01T09:00:00+03:00",
  "endAt": "2027-03-15T00:00:00+03:00"
}
```

Look at it before its date, then push to `main`:

```bash
ANNOUNCEMENTS_AT=2027-03-02T12:00:00+03:00 pnpm dev
```

In PowerShell, run `$env:ANNOUNCEMENTS_AT = "2027-03-02T12:00:00+03:00"` first and `pnpm dev` after it. Close that window when you are done.

| Field                  | Meaning                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`                 | `highlight`, `product`, `release`, `event`, `roadmap`, `year-end` or `studio`. The list on the home page prints it                              |
| `status`               | See below                                                                                                                                       |
| `placement`            | See below                                                                                                                                       |
| `priority`             | 0 to 100. The highest comes first, then the newest start. Default 0                                                                             |
| `theme`                | Panel color: `neutral` or a product tone (`blue`, `green`, `purple`, `orange`, `graphite`, `silver`, `yellow`). Default `neutral`               |
| `title`, `description` | Up to 90 and 240 characters, always in both languages                                                                                           |
| `image`                | Optional. One picture and one text for screen readers per language                                                                              |
| `cta`                  | Optional button: `label` in both languages and `url`, an `https://` address or a page such as `/products/`. The language is added by itself     |
| `startAt`, `endAt`     | Full times with a time zone. Türkiye is `+03:00`. `endAt` is the first moment it is gone                                                        |
| `reference`            | `{ "product": "<id>" }`, required for `product` and `release`, or `{ "event": … }`, required for `event`. Gives a button when there is no `cta` |

An event:

```json
"reference": {
  "event": {
    "url": "https://example.com/event",
    "startsAt": "2027-05-01T19:00:00+03:00",
    "place": { "en": "Istanbul", "tr": "İstanbul" }
  }
}
```

## Schedule and end one

| `status`              | On the site                                       |
| --------------------- | ------------------------------------------------- |
| `draft`               | Never                                             |
| `scheduled`, `active` | From `startAt` to `endAt`. Both words do the same |
| `expired`             | Never, whatever the dates say                     |

- **Start:** the site is static, so a new announcement needs a deployment. The Deploy workflow looks every hour and deploys when something started or ended. Expect it within about an hour, sometimes later, because GitHub delays scheduled runs when it is busy. For an exact moment, run the workflow by hand: Actions, Deploy, Run workflow. The text is not in the page source before that.
- **End:** exact. A small script in the page removes an entry whose time is over before it is drawn. Without JavaScript it stays until the next deployment.

## Choose the place

| `placement`      | Where                                   | Shows at most |
| ---------------- | --------------------------------------- | ------------- |
| `home-highlight` | Home page, below the introduction       | 1             |
| `home-updates`   | Home page, a list above latest releases | 4             |
| `about-studio`   | About page, campaign pictures           | 4             |

When there are more, `priority` decides. A placement without an active announcement leaves nothing on the page. When the highlight ends, the next one follows with the next deployment.

## Add a picture from the social card tool

The site only reads finished picture files. It does not run the tool.

1. Make the card as [Social cards](social-cards.md) describes. Wide pictures fit best, such as `landscape`.
2. Copy the file to `src/assets/announcements/`. PNG, JPEG and WebP work. The build makes the smaller sizes.
3. Name it in the announcement. Both languages may use the same file:

```json
"image": {
  "en": { "src": "../../assets/announcements/my-card-en.png", "alt": "What the picture shows" },
  "tr": { "src": "../../assets/announcements/my-card-tr.png", "alt": "Resimde ne olduğu" }
}
```

The title stands next to the picture, so a picture with few words reads better.

## Turn one off

Set `"status": "expired"` and push. Delete the file and its picture when you no longer need them.

## Where the code is

`src/schemas/announcement.ts` holds the fields and placements, `src/lib/announcements.ts` the rules, `src/components/announcements` the four sections. `tests/fixtures/announcements` holds samples for the browser tests.
