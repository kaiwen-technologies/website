/** Sizes in pixels. `story` keeps its top and bottom free, because apps draw their own controls there. */
export const formats = {
  og: { width: 1200, height: 630 },
  landscape: { width: 1600, height: 900 },
  square: { width: 1080, height: 1080 },
  portrait: { width: 1080, height: 1350 },
  story: { width: 1080, height: 1920 },
} as const;
export type FormatName = keyof typeof formats;

/** What each platform shows without cropping. */
export const platforms = {
  x: ["landscape"],
  linkedin: ["og", "portrait"],
  instagram: ["square", "portrait", "story"],
  discord: ["landscape"],
  facebook: ["og", "square"],
} as const satisfies Record<string, readonly FormatName[]>;
export type PlatformName = keyof typeof platforms;
