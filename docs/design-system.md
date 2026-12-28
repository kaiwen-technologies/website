# Design system

The base is [Kaiwen UI](https://ui.kaiwen.com.tr): its neutral tokens, button and badge styles, and its light and dark themes. The website adds four things.

**The blade.** The Kaiwen mark is made of three blades with tight and wide corners in turn. Panels use the same shape: `blade` for large ones, `blade-small` for buttons. Tables, code and inputs keep plain corners.

**Product tones.** Each product has one color, taken from the Kaiwen Agent mascots. Tones appear on product panels and markers, never on text or controls.

**Type.** Funnel Display for headings, Funnel Sans for text. Both are served from this site. Sizes are `text-hero`, `text-section`, `text-title`, `text-lead`, `text-body` and `text-note`.

**The home page mark.** Each blade is a window onto one product. It is the one large gesture of the site; keep everything around it quiet.

**Drop-downs and scrollbars.** `Select.astro` is a native `select` with a styled list where the browser supports it, and the system list elsewhere. Scrollbars are thin, without arrows; the rules are in `global.css`.

## Change the theme

- Colors, tones, spacing and header height: `src/styles/tokens.css`, with a light and a dark value.
- Shapes, type sizes and layout utilities (`wrap`, `section-gap`, `reading`): `src/styles/global.css`.
- Social images are drawn without a browser, so their tones are repeated as hex values in `src/lib/canvas.ts`. Change both; a test compares them.
- Icons and the logo files in `public/` are made from `src/config/mark.ts` by `node scripts/brand-assets.ts`.

To add a tone, add it to `tones` in `src/schemas/product.ts`, to `tokens.css` and to `canvas.ts`.

## Rules

- Contrast is at least 4.5:1 for text and 3:1 for controls. Tests check both themes.
- Controls are at least 44 pixels high, small links at least 24.
- Motion answers an action, except for the mark on the home page. `prefers-reduced-motion` removes it.
- Do not use color alone to carry meaning. The chart also uses filled and open dots.
