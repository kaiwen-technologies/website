import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { loadAnnouncements, root } from "../../scripts/records.ts";
import { emptySnapshot, newestFetch } from "../../src/integrations/sync.ts";
import { announcementProblems, buildTime, dayOf, isVisible, timedContent, visibleIn } from "../../src/lib/announcements.ts";
import { plainAnnouncementSchema } from "../../src/schemas/announcement.ts";

const base = {
  id: "sample",
  type: "highlight",
  status: "scheduled",
  placement: "home-highlight",
  title: { en: "Title", tr: "Başlık" },
  description: { en: "Text", tr: "Metin" },
  startAt: "2027-01-01T00:00:00+03:00",
  endAt: "2027-01-11T00:00:00+03:00",
};
const item = (changes: Record<string, unknown> = {}) => plainAnnouncementSchema.parse({ ...base, ...changes });
/** Fields that are wrong. */
const problems = (changes: Record<string, unknown>) =>
  plainAnnouncementSchema.safeParse({ ...base, ...changes }).error?.issues.map(({ path }) => path.join(".")) ?? [];
const at = (time: string) => Date.parse(time);

afterEach(() => vi.unstubAllEnvs());

describe("visibility", () => {
  const during = at("2027-01-05T12:00:00Z");
  it("shows scheduled and active entries inside their dates only", () => {
    for (const status of ["scheduled", "active"]) {
      expect(isVisible(item({ status }), during), status).toBe(true);
      expect(isVisible(item({ status }), at("2026-12-31T12:00:00Z")), status).toBe(false);
      expect(isVisible(item({ status }), at("2027-02-01T00:00:00Z")), status).toBe(false);
    }
  });
  it("never shows drafts and entries that were stopped by hand", () => {
    expect(isVisible(item({ status: "draft" }), during)).toBe(false);
    expect(isVisible(item({ status: "expired" }), during)).toBe(false);
  });
  it("includes the first moment and leaves out the last, in the written time zone", () => {
    const entry = item();
    expect(isVisible(entry, at("2026-12-31T20:59:59.999Z"))).toBe(false);
    expect(isVisible(entry, at("2026-12-31T21:00:00Z"))).toBe(true);
    expect(isVisible(entry, at("2027-01-10T20:59:59.999Z"))).toBe(true);
    expect(isVisible(entry, at("2027-01-10T21:00:00Z"))).toBe(false);
  });
  it("orders by priority, then by the newest start, and keeps to the size of the placement", () => {
    const list = [
      item({ id: "old", placement: "home-updates" }),
      item({ id: "new", placement: "home-updates", startAt: "2027-01-02T00:00:00Z" }),
      item({ id: "important", placement: "home-updates", priority: 5 }),
      item({ id: "elsewhere", placement: "about-studio", priority: 99 }),
      item({ id: "draft", placement: "home-updates", status: "draft", priority: 99 }),
    ];
    expect(visibleIn(list, "home-updates", during).map(({ id }) => id)).toEqual(["important", "new", "old"]);
    const two = [item({ id: "a", priority: 1 }), item({ id: "b", priority: 2 })];
    expect(visibleIn(two, "home-highlight", during).map(({ id }) => id)).toEqual(["b"]);
    expect(visibleIn([], "home-updates", during)).toEqual([]);
  });
});

describe("content", () => {
  it("rejects a missing translation", () => {
    expect(problems({ title: { en: "Only English" } })).toEqual(["title.tr"]);
    expect(problems({ description: { en: "Text", tr: "" } })).toEqual(["description.tr"]);
    expect(problems({ image: { en: { src: "a.webp", alt: "A" } } })).toEqual(["image.tr"]);
    expect(problems({ cta: { label: { tr: "Aç" }, url: "/products/" } })).toEqual(["cta.label.en"]);
  });
  it("rejects dates without a time zone and ranges that end before they start", () => {
    expect(problems({ startAt: "2027-01-01T00:00:00" })).toContain("startAt");
    expect(problems({ startAt: "2027-01-01" })).toContain("startAt");
    expect(problems({ endAt: "2026-01-01T00:00:00Z" })).toEqual(["endAt"]);
    expect(problems({ endAt: "2026-12-31T21:00:00Z" }), "same moment").toEqual(["endAt"]);
  });
  it("rejects unknown fields and values", () => {
    expect(problems({ status: "live" })).toEqual(["status"]);
    expect(problems({ placement: "sidebar" })).toEqual(["placement"]);
    expect(problems({ priority: -1 })).toEqual(["priority"]);
    expect(problems({ theme: "rainbow" })).toEqual(["theme"]);
    expect(problems({ titel: "x" })).toHaveLength(1);
  });
  it("accepts https addresses and pages of this site as links", () => {
    const url = (value: string) => problems({ cta: { label: base.title, url: value } });
    for (const good of ["https://example.com/a", "/", "/products/agent/", "/about/#team"]) expect(url(good), good).toEqual([]);
    for (const bad of ["http://example.com", "//example.com/", "/products", "javascript:alert(1)", "products/"]) expect(url(bad), bad).not.toEqual([]);
  });
  it("asks for the event or product an entry is about", () => {
    expect(problems({ type: "event" })).toEqual(["reference"]);
    expect(problems({ type: "product" })).toEqual(["reference"]);
    expect(problems({ type: "release", reference: { product: "kaiwen-ui" } })).toEqual([]);
    expect(problems({ type: "event", reference: { event: { url: "https://example.com", startsAt: base.startAt } } })).toEqual([]);
  });
  it("finds a wrong file name and a product that is not published", () => {
    const entry = item({ type: "product", reference: { product: "secret" } });
    expect(announcementProblems([{ file: "sample", data: entry }], ["secret"])).toEqual([]);
    expect(announcementProblems([{ file: "other", data: entry }], ["kaiwen-ui"])).toHaveLength(2);
  });
  it("accepts every entry of the site and every sample, and their pictures exist", async () => {
    for (const folder of ["src/content/announcements", "tests/fixtures/announcements"]) {
      vi.stubEnv("ANNOUNCEMENTS_DIR", join(root, folder));
      const entries = await loadAnnouncements();
      expect(entries).toHaveLength((await readdir(join(root, folder))).filter((file) => file.endsWith(".json")).length);
      for (const { image } of entries) for (const picture of image ? [image.en, image.tr] : []) await readFile(join(root, folder, picture.src));
    }
  });
});

describe("time", () => {
  it("reads the moment to preview and refuses one without a time zone", () => {
    expect(buildTime("2027-01-01T00:00:00+03:00")).toBe(at("2026-12-31T21:00:00Z"));
    expect(() => buildTime("2027-01-01")).toThrow(/ANNOUNCEMENTS_AT/);
    expect(() => buildTime("tomorrow")).toThrow(/ANNOUNCEMENTS_AT/);
  });
  it("shows the day as it was written", () => {
    expect(dayOf("2027-01-01T00:00:00+03:00")).toBe("2027-01-01");
  });
  it("notices a start, an end and a new year since the last deployment", () => {
    const list = [item()];
    const state = (time: string) => timedContent(list, at(time));
    expect(state("2026-12-31T20:00:00Z")).not.toBe(state("2026-12-31T21:00:00Z"));
    expect(state("2027-01-02T00:00:00Z")).toBe(state("2027-01-03T00:00:00Z"));
    expect(state("2027-01-10T20:00:00Z")).not.toBe(state("2027-01-10T21:00:00Z"));
    expect(timedContent([], at("2026-12-31T23:59:59Z"))).not.toBe(timedContent([], at("2027-01-01T00:00:00Z")));
  });
  it("takes the newest fetch as the time of the last deployment", () => {
    const entry = (fetchedAt: string) => ({ fetchedAt, data: {} });
    const snapshot = { ...emptySnapshot, repositories: { a: entry("2026-01-01T00:00:00Z") }, packages: { b: entry("2026-01-03T00:00:00Z") } };
    expect(newestFetch(snapshot as unknown as typeof emptySnapshot)).toBe(at("2026-01-03T00:00:00Z"));
    expect(newestFetch(emptySnapshot)).toBe(0);
  });
});
