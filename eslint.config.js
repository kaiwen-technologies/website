import js from "@eslint/js";
import astro from "eslint-plugin-astro";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig(
  globalIgnores(["dist/", "dist-preview/", "dist-samples/", ".astro/", "public/", "test-results/", "playwright-report/", "reports/", "social-output/"]),
  js.configs.recommended,
  tseslint.configs.strict,
  astro.configs.recommended,
  astro.configs["jsx-a11y-recommended"],
  {
    rules: {
      // TypeScript checks names itself.
      "no-undef": "off",
      "no-empty": ["error", { allowEmptyCatch: true }],
      // A region that scrolls must be reachable with the keyboard.
      "astro/jsx-a11y/no-noninteractive-tabindex": ["error", { roles: ["group"], tags: [] }],
      "@typescript-eslint/no-non-null-assertion": "off",
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^(_|Props$)" }],
    },
  },
);
