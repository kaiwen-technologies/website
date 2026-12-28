# Social cards

Images for posts on X, LinkedIn, Instagram and Discord, made on your computer from a JSON file. The tool lives in `tools/social`. The site does not import it, and nothing it makes is published.

The image that appears when somebody shares a link to a page is a different thing: the build makes it by itself (`src/lib/og.ts`). Both use the same fonts, colors and logo from `src/lib/canvas.ts`.

## Commands

| Command                                         | Does                                                          |
| ----------------------------------------------- | ------------------------------------------------------------- |
| `pnpm social:generate`                          | Asks for the content, saves the answers and makes the images  |
| `pnpm social:generate card.json other.json`     | Makes every card in the files                                 |
| `pnpm social:generate card.json --check`        | Only checks the file                                          |
| `pnpm social:generate card.json --out ../cards` | Writes to another folder                                      |
| `pnpm social:generate --list`                   | Lists templates, products, formats and platforms              |
| `pnpm social:gallery`                           | Makes every example and the preview page. Takes half a minute |

Images go to `social-output/<name>/<name>-<language>-<theme>-<format>.png`. Git ignores that folder.

The gallery is `social-output/index.html`. Open it in a browser. It shows every template with filters for format, theme and language, and below that the automatic image of every page from the last `pnpm build`.

## A first card

```json
{
  "$schema": "../tools/social/card.schema.json",
  "name": "gateway-release",
  "template": "release",
  "product": "kaiwen-gateway",
  "locales": ["en", "tr"],
  "platforms": ["x", "linkedin", "instagram"]
}
```

There is no version in this file. The tool takes the newest one from `src/data/generated/snapshot.json`. Run `pnpm sync` first if the release is new.

This repository is public. Save files about work that is not announced in `social-output/` or outside the repository.

## Templates

| Template         | Shows                                             | Needs                                                       |
| ---------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| `product-launch` | The product on its color                          | `product` or `title`                                        |
| `release`        | The version number, very large                    | `product`, or `title` and `version`                         |
| `feature`        | The product inside one blade of the mark          | `product` or `title`                                        |
| `benchmark`      | Bars from zero, with the values written out       | `benchmark` and `source`, or `research`                     |
| `research`       | A large question and up to four findings          | `research` or `title`                                       |
| `milestone`      | One number on a page that is all color            | `metric`, or one entry in `stats` and `source`              |
| `open-source`    | The mark, the repository, its license and command | `product` with a license, or `title`                        |
| `announcement`   | Very large words                                  | `title`                                                     |
| `coming-soon`    | The mark with two parts still open                | `title`                                                     |
| `showcase`       | A screenshot                                      | `product` with a screenshot in the catalog, or `screenshot` |

Wide images of `release`, `milestone` and `showcase` leave the description out. So does a wide `open-source` image that has a command.

## Fields

| Field                  | Meaning                                                                                                   |
| ---------------------- | --------------------------------------------------------------------------------------------------------- |
| `name`                 | Folder and file name, such as `drop-release`                                                              |
| `template`             | One of the names above                                                                                    |
| `product`, `research`  | The `id` of a published record. Fills in name, texts, color, logo and address                             |
| `title`, `description` | Up to 110 and 280 characters. The default is the text of the record                                       |
| `subtitle`             | The name at the top left. The default is the product name                                                 |
| `label`                | The category at the top right, such as "New version"                                                      |
| `version`, `date`      | With a product, both must match a published release. `date` is written `2026-12-29`                       |
| `stats`                | One to four entries of `value` and `label`. Needs `source`                                                |
| `metric`               | `github-stars` or `huggingface-downloads`, taken from the snapshot                                        |
| `benchmark`            | `unit` and two to six `items` of `label`, `value` and `highlight`. Needs `source`                         |
| `source`               | Where your numbers come from. It is printed on the card                                                   |
| `command`              | One line of code, for `feature` and `open-source`                                                         |
| `screenshot`, `image`  | A PNG, JPEG, WebP or SVG file, relative to the repository. `image` replaces the drawing of the product    |
| `url`                  | The default is the page of the product                                                                    |
| `tone`                 | `blue`, `green`, `purple`, `orange`, `graphite`, `silver` or `yellow`. The default is the product's color |
| `locales`, `themes`    | `en`, `tr` and `light`, `dark`. The default is English and light                                          |
| `formats`              | Names below, or `{ "name": "wide", "width": 1500, "height": 800 }`                                        |
| `platforms`            | `x`, `linkedin`, `instagram`, `discord`, `facebook`. Adds the formats each one shows without cropping     |
| `output`               | `png`, `svg` or both                                                                                      |

A text is one string, or `{ "en": "…", "tr": "…" }` when the card has two languages.

| Format      | Size         |
| ----------- | ------------ |
| `og`        | 1200 by 630  |
| `landscape` | 1600 by 900  |
| `square`    | 1080 by 1080 |
| `portrait`  | 1080 by 1350 |
| `story`     | 1080 by 1920 |

Story images leave the top and bottom free, because the apps draw their own buttons there. In an SVG all letters are outlines. Screenshots and logos inside it stay pixels.

## Many cards at once

A file may hold a list. Each card is made in all of its languages, themes and formats.

```json
[
  { "name": "drop-launch", "template": "product-launch", "product": "kaiwen-drop", "platforms": ["x"] },
  { "name": "ui-open", "template": "open-source", "product": "kaiwen-ui", "themes": ["light", "dark"], "platforms": ["linkedin"] }
]
```

## What the tool refuses

- a product that is hidden or not in the catalog
- a version or date that GitHub or the registry has not published
- your own numbers without a source, and a metric that is zero
- an open source card for a product without a license

Text that is too long gets smaller. If it still does not fit, the image is written with cut text, the file is listed, and the command ends with an error. Shorten the text and run it again.

The tool checks where numbers come from, not whether a sentence is true. Read the card before you post it.

## For agents

Request: "Generate a Kaiwen Gateway release announcement for X, LinkedIn, and Instagram using the official brand templates and verified release metadata."

1. Run `pnpm social:generate --list` to find the product `id`.
2. Run `pnpm sync` if the release is from today.
3. Write the file under "A first card" to `social-output/gateway-release.json`.
4. Run `pnpm social:generate social-output/gateway-release.json`.
5. Look at every image before you hand it over.

Leave out what you do not know. Do not write a version, number or claim to fill a field.

## Changing the tool

**A new product** needs nothing here. Add its record as `docs/content.md` describes. Without a logo the card shows the Kaiwen mark. To give it a drawing of its own, add it to `motifs` in `kit.ts`.

**A new template:** write a file in `tools/social/templates` that takes a card and returns a drawing, starting from `frame` and `copy` in `kit.ts`. Add its name to `templateNames` in `schema.ts`, to `templates/index.ts`, its label to both languages in `resolve.ts`, and an example to `examples/gallery.json`. The tests then cover it by themselves.

**A new field:** add it to `schema.ts` and run `pnpm social:generate --schema`.

**Colors, logo and fonts:** colors are in `src/styles/tokens.css` and again in `src/lib/canvas.ts`, the logo is in `src/config/mark.ts`, the fonts are listed in `canvas.ts`. Run `pnpm social:gallery` afterwards and look at the result.
