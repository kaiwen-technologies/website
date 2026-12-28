// @ts-check
import mdx from "@astrojs/mdx";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";
import { legacyRedirects } from "./src/config/legacy.ts";
import { site } from "./src/config/site.ts";
import { postbuild } from "./src/integrations/postbuild.ts";

/**
 * Production is always the root of the custom domain. The preview build for
 * https://kaiwen-technologies.github.io/website/ sets SITE_BASE=/website/. Canonical URLs do not change.
 */
const base = process.env.SITE_BASE || "/";
if (!base.startsWith("/") || !base.endsWith("/")) throw new Error("SITE_BASE must start and end with a slash.");

export default defineConfig({
  site: site.url,
  base,
  output: "static",
  trailingSlash: "always",
  build: { format: "directory" },
  redirects: Object.fromEntries(Object.entries(legacyRedirects).map(([from, to]) => [from, base.slice(0, -1) + to])),
  integrations: [react(), mdx(), postbuild()],
  vite: {
    plugins: [tailwindcss()],
    // The security policy allows fonts from this site only, so none may become a data URL.
    build: { assetsInlineLimit: (file) => (file.endsWith(".woff2") ? false : undefined) },
  },
  devToolbar: { enabled: false },
});
