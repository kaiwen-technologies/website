import { z } from "astro/zod";
import { httpsUrl, localized, slug } from "./common.ts";
import { tones } from "./product.ts";

export const announcementTypes = ["highlight", "product", "release", "event", "roadmap", "year-end", "studio"] as const;
/** `scheduled` and `active` both follow the dates. `draft` and `expired` keep an entry off the site whatever the dates say. */
export const announcementStatuses = ["draft", "scheduled", "active", "expired"] as const;
/** Where an entry appears, and how many fit there. */
export const placements = { "home-highlight": 1, "home-updates": 4, "about-studio": 4 } as const;
export type Placement = keyof typeof placements;

/** With `Z` or an offset such as `+03:00`, so the moment is the same on every computer. */
const moment = z.iso.datetime({ offset: true, error: "Must be a full time with a time zone, such as 2027-01-01T00:00:00+03:00" });
const link = z.union([httpsUrl, z.string().regex(/^\/(?:[a-z0-9-]+\/)*(?:#[\w-]+)?$/, "Must be an https:// address or a page such as /products/")]);

/** `image` is Astro's image helper; scripts and tests that run outside Astro pass a plain string schema. */
export const announcementSchema = <Image extends z.ZodType>(image: () => Image) => {
  const picture = z.object({ src: image(), alt: z.string().min(1).max(250) }).strict();
  return z
    .object({
      /** The file name without `.json`. */
      id: slug,
      type: z.enum(announcementTypes),
      status: z.enum(announcementStatuses),
      placement: z.enum(Object.keys(placements) as [Placement, ...Placement[]]),
      /** The highest number comes first. */
      priority: z.number().int().min(0).max(100).default(0),
      /** Color of the panel. */
      theme: z.enum(["neutral", ...tones]).default("neutral"),
      title: z.object({ en: localized.shape.en.max(90), tr: localized.shape.tr.max(90) }).strict(),
      description: z.object({ en: localized.shape.en.max(240), tr: localized.shape.tr.max(240) }).strict(),
      /** One picture per language. Both may name the same file. */
      image: z.object({ en: picture, tr: picture }).strict().optional(),
      cta: z.object({ label: localized, url: link }).strict().optional(),
      /** Shown from `startAt` up to, but not including, `endAt`. */
      startAt: moment,
      endAt: moment,
      reference: z
        .union([
          z.object({ product: slug }).strict(),
          z.object({ event: z.object({ url: httpsUrl, startsAt: moment, place: localized.optional() }).strict() }).strict(),
        ])
        .optional(),
    })
    .strict()
    .superRefine((item, context) => {
      const issue = (path: string, message: string) => context.addIssue({ code: "custom", path: [path], message });
      if (Date.parse(item.endAt) <= Date.parse(item.startAt)) issue("endAt", "Must be later than startAt");
      if (item.type === "event" && !(item.reference && "event" in item.reference)) issue("reference", "An event needs its address and date");
      if ((item.type === "product" || item.type === "release") && !(item.reference && "product" in item.reference))
        issue("reference", "Needs the id of a published product");
    });
};

export const plainAnnouncementSchema = announcementSchema(() => z.string());
export type AnnouncementRecord = z.infer<typeof plainAnnouncementSchema>;
