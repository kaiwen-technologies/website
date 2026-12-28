import { describe, expect, it, vi } from "vitest";
import { normalizeRepository } from "../../src/integrations/github.ts";
import { getJson, requestedDelay } from "../../src/integrations/http.ts";
import { pointsToTrustedRepository } from "../../src/integrations/identity.ts";
import { normalizeNpm } from "../../src/integrations/npm.ts";
import { normalizePypi } from "../../src/integrations/pypi.ts";
import { contentHash, emptySnapshot, isOlderThan, planJobs, synchronize } from "../../src/integrations/sync.ts";
import { product } from "../fixtures/records.ts";

const repository = (changes = {}) => ({
  name: "app",
  owner: { login: "kaiwen-technologies" },
  private: false,
  html_url: "https://github.com/kaiwen-technologies/app",
  description: null,
  license: { spdx_id: "MIT" },
  language: "Rust",
  pushed_at: "2026-01-01T00:00:00Z",
  stargazers_count: 3,
  ...changes,
});
const releases = (changes = {}) => [
  {
    id: 1,
    tag_name: "v1",
    name: "",
    draft: false,
    prerelease: false,
    published_at: "2026-01-01T00:00:00Z",
    html_url: "https://github.com/kaiwen-technologies/app/releases/tag/v1",
    body: "a\r\nb",
    assets: [
      {
        name: "app.exe",
        size: 5,
        state: "uploaded",
        browser_download_url: "https://github.com/kaiwen-technologies/app/releases/download/v1/app.exe",
        digest: `sha256:${"a".repeat(64)}`,
      },
      { name: "evil.exe", size: 5, state: "uploaded", browser_download_url: "https://example.com/evil.exe" },
      { name: "half.exe", size: 5, state: "starter", browser_download_url: "https://github.com/kaiwen-technologies/app/releases/download/v1/half.exe" },
    ],
    ...changes,
  },
];
const answer = (body: unknown, status = 200, headers = {}) => new Response(JSON.stringify(body), { status, headers });
const sleep = async () => {};

describe("GitHub", () => {
  it("keeps finished files from the same repository only", () => {
    const [release] = normalizeRepository(repository(), releases()).releases;
    expect(release!.assets.map((asset) => asset.name)).toEqual(["app.exe"]);
    expect(release!.assets[0]!.sha256).toBe("a".repeat(64));
    expect(release).toMatchObject({ name: "v1", notes: "a\nb" });
  });
  it("drops drafts and refuses private or foreign repositories", () => {
    expect(normalizeRepository(repository(), releases({ draft: true })).releases).toEqual([]);
    expect(() => normalizeRepository(repository({ private: true }), [])).toThrow(/private/);
    expect(() => normalizeRepository(repository({ owner: { login: "someone" } }), [])).toThrow(/Untrusted/);
  });
});

describe("package identity", () => {
  it("accepts repositories of trusted owners only", () => {
    const trusted = ["kaiwen-technologies"];
    expect(pointsToTrustedRepository(["git+https://github.com/Kaiwen-Technologies/x.git"], trusted)).toBe(true);
    expect(pointsToTrustedRepository(["https://github.com/other/x", null], trusted)).toBe(false);
    expect(pointsToTrustedRepository(["https://evil.com/github.com/kaiwen-technologies/x"], trusted)).toBe(false);
  });
  it("refuses a name that someone else registered", () => {
    const npm = {
      name: "x",
      "dist-tags": { latest: "1.0.0-beta.1" },
      time: {},
      repository: "https://github.com/kaiwen-technologies/x",
      maintainers: [{ name: "stranger" }],
    };
    expect(() => normalizeNpm(npm, null)).toThrow(/trusted/);
    expect(normalizeNpm({ ...npm, maintainers: [{ name: "imthekaiwen" }] }, null)).toMatchObject({ prerelease: true, metrics: null });
    expect(() => normalizePypi({ info: { name: "x", version: "1", project_urls: null }, urls: [] })).toThrow(/trusted/);
  });
});

describe("requests", () => {
  it("retries a server error, then returns the answer", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(answer({}, 503))
      .mockResolvedValueOnce(answer({ ok: 1 }));
    expect(await getJson("https://x.test", { fetch, sleep })).toEqual({ ok: 1 });
    expect(fetch).toHaveBeenCalledTimes(2);
  });
  it("does not retry a missing page", async () => {
    const fetch = vi.fn().mockResolvedValue(answer({}, 404));
    await expect(getJson("https://x.test", { fetch, sleep })).rejects.toThrow("404");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("gives up at once when the quota is used up for a long time", async () => {
    const reset = String(Math.floor(Date.now() / 1000) + 3000);
    const fetch = vi.fn().mockResolvedValue(answer({}, 403, { "x-ratelimit-remaining": "0", "x-ratelimit-reset": reset }));
    await expect(getJson("https://x.test", { fetch, sleep })).rejects.toThrow("403");
    expect(fetch).toHaveBeenCalledTimes(1);
  });
  it("reads the requested delay", () => {
    expect(requestedDelay(new Headers({ "retry-after": "3" }))).toBe(3000);
    expect(requestedDelay(new Headers())).toBeNull();
  });
});

describe("synchronization", () => {
  const url = (input: unknown) => String(input);
  const good = vi.fn(async (input: unknown) => answer(url(input).includes("/releases") ? releases() : repository()));
  const jobs = (fetch: unknown, token?: string) => planJobs([product("app")], [], { fetch: fetch as typeof globalThis.fetch, sleep, token });

  it("keeps the last good data when a provider fails", async () => {
    const first = await synchronize(jobs(good), emptySnapshot, new Date("2026-01-01T00:00:00Z"));
    expect(first.failures).toEqual([]);
    const second = await synchronize(
      jobs(async () => answer({}, 500)),
      first.snapshot,
      new Date("2026-02-01T00:00:00Z"),
    );
    expect(second.failures).toMatchObject([{ key: "kaiwen-technologies/app", kept: true }]);
    expect(second.snapshot).toEqual(first.snapshot);
  });
  it("omits a source that never answered", async () => {
    const result = await synchronize(
      jobs(async () => answer({}, 500)),
      emptySnapshot,
    );
    expect(result.failures[0]!.kept).toBe(false);
    expect(result.snapshot).toEqual(emptySnapshot);
  });
  it("treats an unexpected answer as a failure", async () => {
    const result = await synchronize(
      jobs(async () => answer({ hello: 1 })),
      emptySnapshot,
    );
    expect(result.failures).toHaveLength(1);
  });
  it("ignores fetch times and counters when it looks for changes", async () => {
    const a = (await synchronize(jobs(good), emptySnapshot, new Date("2026-01-01T00:00:00Z"))).snapshot;
    const popular = async (input: unknown) => answer(url(input).includes("/releases") ? releases() : repository({ stargazers_count: 99 }));
    const b = (await synchronize(jobs(popular), a, new Date("2026-03-01T00:00:00Z"))).snapshot;
    const renamed = async (input: unknown) => answer(url(input).includes("/releases") ? releases({ tag_name: "v2" }) : repository());
    const c = (await synchronize(jobs(renamed), a)).snapshot;
    expect(contentHash(b)).toBe(contentHash(a));
    expect(contentHash(c)).not.toBe(contentHash(a));
  });
  it("notices data that has not been refreshed for a week", async () => {
    const { snapshot } = await synchronize(jobs(good), emptySnapshot, new Date("2026-01-01T00:00:00Z"));
    expect(isOlderThan(snapshot, 7, Date.parse("2026-01-05T00:00:00Z"))).toBe(false);
    expect(isOlderThan(snapshot, 7, Date.parse("2026-01-09T00:00:00Z"))).toBe(true);
    expect(isOlderThan(emptySnapshot, 7)).toBe(false);
  });
  it("sends the token to GitHub and to no other service", async () => {
    const seen: [string, string | null][] = [];
    const spy = async (input: unknown, init?: RequestInit) => {
      seen.push([new URL(url(input)).host, new Headers(init?.headers).get("authorization")]);
      return answer({});
    };
    const record = product("app", { packages: [{ registry: "npm", name: "x", install: "x", role: { en: "x", tr: "x" } }] });
    await synchronize(planJobs([record], [], { fetch: spy as typeof fetch, sleep, token: "t" }), emptySnapshot);
    expect(seen.filter(([, value]) => value).every(([host]) => host === "api.github.com")).toBe(true);
    expect(seen.some(([host]) => host === "registry.npmjs.org")).toBe(true);
  });
});
