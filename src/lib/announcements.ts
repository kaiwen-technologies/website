import { placements, type AnnouncementRecord, type Placement } from "../schemas/announcement.ts";

type Timed = Pick<AnnouncementRecord, "id" | "status" | "startAt" | "endAt">;
type Placed = Timed & Pick<AnnouncementRecord, "placement" | "priority">;

/** The time a build stands for. ANNOUNCEMENTS_AT previews another moment; the deploy workflow never sets it. */
export function buildTime(value = process.env.ANNOUNCEMENTS_AT): number {
  if (!value) return Date.now();
  const time = Date.parse(value);
  if (Number.isNaN(time) || !/(?:Z|[+-]\d\d:\d\d)$/.test(value)) throw new Error("ANNOUNCEMENTS_AT must look like 2027-01-01T12:00:00+03:00");
  return time;
}

/** The start belongs to the range, the end does not. */
export const isVisible = ({ status, startAt, endAt }: Timed, at: number) =>
  status !== "draft" && status !== "expired" && Date.parse(startAt) <= at && at < Date.parse(endAt);

/** What a placement shows at a moment: highest priority first, then the newest. */
export const visibleIn = <T extends Placed>(items: T[], placement: Placement, at: number): T[] =>
  items
    .filter((item) => item.placement === placement && isVisible(item, at))
    .sort((a, b) => b.priority - a.priority || Date.parse(b.startAt) - Date.parse(a.startAt) || a.id.localeCompare(b.id))
    .slice(0, placements[placement]);

/** Rules that span several files. An empty list means everything is valid. */
export function announcementProblems(entries: { file: string; data: Pick<AnnouncementRecord, "id" | "reference"> }[], publishedProducts: string[]): string[] {
  return entries.flatMap(({ file, data }) => [
    ...(data.id === file ? [] : [`${file}: id "${data.id}" must match the file name`]),
    ...(data.reference && "product" in data.reference && !publishedProducts.includes(data.reference.product)
      ? [`${file}: there is no published product "${data.reference.product}"`]
      : []),
  ]);
}

/** Everything on the site that changes with time alone: which announcements show, and the year in the footer. */
export const timedContent = (items: Timed[], at: number) =>
  JSON.stringify([
    new Date(at).getUTCFullYear(),
    items
      .filter((item) => isVisible(item, at))
      .map(({ id }) => id)
      .sort(),
  ]);

/** The day as written in the file. Converting it to another time zone could show the day before. */
export const dayOf = (moment: string) => moment.slice(0, 10);
