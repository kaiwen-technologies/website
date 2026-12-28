import { z } from "astro/zod";
import { httpsUrl, localized, regexSource, slug } from "./common.ts";

export const categories = ["infrastructure", "interface", "models", "desktop"] as const;
export const lifecycles = ["stable", "beta", "alpha", "experimental", "in-development", "archived"] as const;
export const platforms = ["python", "web", "windows", "macos", "linux", "ios", "android"] as const;
export const tones = ["blue", "green", "purple", "orange", "graphite", "silver", "yellow"] as const;
export const registries = ["npm", "pypi", "crates"] as const;

export const releaseAssetRule = z
  .object({
    platform: z.enum(["windows", "macos", "linux", "ios", "android"]),
    arch: z.enum(["x64", "arm64", "universal"]),
    kind: z.enum(["exe", "msi", "zip", "dmg", "appimage", "deb"]),
    /** Regular expression matched against the full asset file name. */
    pattern: regexSource,
  })
  .strict();

const packageRef = z
  .object({
    registry: z.enum(registries),
    name: z.string().min(1),
    /** `{version}` is replaced by the verified version from the registry. */
    install: z.string().min(1),
    role: localized,
  })
  .strict();

const section = z
  .object({
    title: localized,
    body: localized,
    code: z
      .object({ language: z.enum(["bash", "python", "toml", "tsx"]), source: z.string() })
      .strict()
      .optional(),
  })
  .strict();

/**
 * One record describes one product. Application, package, download, open-source and
 * changelog pages are views of these records. `image` is Astro's image helper; scripts
 * that run outside Astro pass a plain string schema.
 */
export const productSchema = <Image extends z.ZodType>(image: () => Image) =>
  z
    .object({
      id: slug,
      slug,
      name: z.string().min(1),
      /** The publication allowlist. Only `published` records reach any page or generated file. */
      visibility: z.enum(["published", "hidden"]),
      /** What the project says about itself. Leave out when it says nothing; never infer it. */
      lifecycle: z.enum(lifecycles).optional(),
      /** Shown next to the lifecycle when the project itself declares a restriction. */
      lifecycleNote: localized.optional(),
      featured: z.boolean().default(false),
      order: z.number().int(),
      category: z.enum(categories),
      tone: z.enum(tones),
      platforms: z.array(z.enum(platforms)).min(1),
      tags: z.array(slug).default([]),
      logo: image().optional(),
      repository: z.object({ owner: z.string().min(1), name: z.string().min(1) }).strict(),
      website: httpsUrl.optional(),
      documentation: httpsUrl.optional(),
      packages: z.array(packageRef).default([]),
      releases: z
        .object({
          /** Allow pre-releases to be offered as downloads. Off unless the product says so. */
          allowPrereleaseDownloads: z.boolean().default(false),
          assets: z.array(releaseAssetRule).default([]),
          notesLanguage: z.enum(["en", "tr"]).default("en"),
          installNote: localized.optional(),
        })
        .strict()
        .default({ allowPrereleaseDownloads: false, assets: [], notesLanguage: "en" }),
      related: z.array(z.object({ id: slug, note: localized }).strict()).default([]),
      visual: z.enum(["agent", "gateway", "ui", "quantization", "notify", "drop", "sidecar"]).optional(),
      gallery: z.array(z.object({ light: image(), dark: image().optional(), alt: localized, caption: localized }).strict()).default([]),
      demo: z.enum(["kaiwen-ui"]).optional(),
      tagline: localized,
      summary: localized,
      sections: z.array(section).default([]),
      limits: z.array(localized).default([]),
    })
    .strict();

export const plainProductSchema = productSchema(() => z.string());
export type ProductRecord = z.infer<typeof plainProductSchema>;
export type AssetRule = z.infer<typeof releaseAssetRule>;
