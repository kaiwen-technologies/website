import { describe, expect, it } from "vitest";
import { downloadableReleases, installCommand, matchAssets, mergeReleases } from "../../src/lib/releases.ts";
import type { AssetRule } from "../../src/schemas/product.ts";
import { release } from "../fixtures/records.ts";

const rule: AssetRule = { platform: "windows", arch: "x64", kind: "exe", pattern: "^App_.+_x64-setup\\.exe$" };
const config = { assets: [rule], allowPrereleaseDownloads: false };

describe("download selection", () => {
  it("picks the installer among other files", () => {
    const files = ["App_1.0_x64-setup.exe", "App_1.0_x64-setup.exe.sig", "latest.json", "source.zip"];
    expect(matchAssets(release(1, files), [rule]).map(({ asset }) => asset.name)).toEqual(["App_1.0_x64-setup.exe"]);
  });
  it("offers nothing when a rule is ambiguous", () => {
    expect(matchAssets(release(1, ["App_1.0_x64-setup.exe", "App_1.1_x64-setup.exe"]), [rule])).toEqual([]);
  });
  it("never offers a source archive, whatever the rule says", () => {
    const loose: AssetRule = { ...rule, kind: "zip", pattern: "\\.zip$" };
    expect(matchAssets(release(1, ["app-src.zip"]), [loose])).toEqual([]);
    expect(matchAssets(release(1, ["Source.zip"]), [loose])).toEqual([]);
  });
  it("falls back to the newest release that has a valid file", () => {
    const list = [release(1, ["App_1_x64-setup.exe"]), release(3, []), release(2, ["App_2_x64-setup.exe"])];
    expect(downloadableReleases(list, config).map((item) => item.release.id)).toEqual([2, 1]);
  });
  it("leaves out pre-releases unless the product allows them", () => {
    const list = [release(2, ["App_2_x64-setup.exe"], { prerelease: true }), release(1, ["App_1_x64-setup.exe"])];
    expect(downloadableReleases(list, config).map((item) => item.release.id)).toEqual([1]);
    expect(downloadableReleases(list, { ...config, allowPrereleaseDownloads: true }).map((item) => item.release.id)).toEqual([2, 1]);
  });
});

it("merges releases newest first without duplicates", () => {
  const merged = mergeReleases([
    { product: "a", source: "O/R", releases: [release(1, []), release(3, [])] },
    { product: "b", source: "o/r", releases: [release(3, [])] },
    { product: "c", source: "o/other", releases: [release(2, [])] },
  ]);
  expect(merged.map((item) => item.guid)).toEqual(["github:o/r:3", "github:o/other:2", "github:o/r:1"]);
});

it("needs a verified version for a pinned command", () => {
  expect(installCommand("pip install x=={version}", "1.2")).toBe("pip install x==1.2");
  expect(installCommand("pip install x=={version}", null)).toBeNull();
  expect(installCommand("npm install x", null)).toBe("npm install x");
});
