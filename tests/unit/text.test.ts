import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { activeAnalyticsToken, readAnalyticsToken } from "../../src/config/analytics.ts";
import { en } from "../../src/i18n/en.ts";
import { formatDate, localizePath, splitLocale, useTranslations, type UiKey } from "../../src/i18n/index.ts";
import { tr } from "../../src/i18n/tr.ts";
import { contentSecurityPolicy } from "../../src/integrations/postbuild.ts";
import { mailto } from "../../src/lib/mailto.ts";
import { renderNotes } from "../../src/lib/notes.ts";

describe("translations", () => {
  it("have the same keys and placeholders in both languages", () => {
    const placeholders = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    expect(Object.keys(tr).sort()).toEqual(Object.keys(en).sort());
    for (const key of Object.keys(en) as UiKey[]) expect(placeholders(tr[key]), key).toEqual(placeholders(en[key]));
  });
  it("fill in values", () => expect(useTranslations("tr")("packages.title")).toBe(tr["packages.title"]));
  it("map paths between languages", () => {
    expect(localizePath("/products/", "tr")).toBe("/tr/products/");
    expect(localizePath("/products/", "en")).toBe("/products/");
    expect(splitLocale("/tr/products/")).toEqual({ locale: "tr", path: "/products/" });
    expect(splitLocale("/products/")).toEqual({ locale: "en", path: "/products/" });
  });
  it("format dates", () => {
    expect(formatDate("2026-12-28T23:30:00Z", "tr")).toBe("28 Aralık 2026");
    expect(formatDate("2026-12-28T23:30:00Z", "en")).toBe("28 December 2026");
  });
});

describe("release notes", () => {
  it("lose scripts, handlers, images and unsafe links", () => {
    const html = renderNotes(`# Hi\n<script>alert(1)</script><img src=x onerror=alert(1)>\n[bad](javascript:alert(1)) [rel](/docs) [ok](https://a.test)`);
    expect(html).not.toMatch(/script|onerror|<img|href="\/|javascript:/);
    expect(html).toContain("<h3>Hi</h3>");
    expect(html).toContain('<a href="https://a.test" rel="nofollow noopener">ok</a>');
  });
});

describe("contact message", () => {
  it("is encoded for mail apps", () => {
    expect(mailto("a@b.test", "Ürün & fiyat", "bir\niki")).toBe("mailto:a@b.test?subject=%C3%9Cr%C3%BCn%20%26%20fiyat&body=bir%0D%0Aiki");
  });
  it("cannot add another header", () => expect(new URL(mailto("a@b.test", "x&bcc=c@d.test", "y")).searchParams.has("bcc")).toBe(false));
});

describe("analytics", () => {
  it("is off without a token and refuses a malformed one", () => {
    expect(readAnalyticsToken(undefined)).toBeNull();
    expect(readAnalyticsToken(" ")).toBeNull();
    expect(readAnalyticsToken("a".repeat(32))).toBe("a".repeat(32));
    expect(() => readAnalyticsToken("paste-token-here")).toThrow();
  });
  it("counts only the real site, not local work or the preview address", () => {
    const env = { PROD: true, BASE_URL: "/", PUBLIC_CLOUDFLARE_ANALYTICS_TOKEN: "a".repeat(32) };
    expect(activeAnalyticsToken(env)).toBe("a".repeat(32));
    expect(activeAnalyticsToken({ ...env, PROD: false })).toBeNull();
    expect(activeAnalyticsToken({ ...env, BASE_URL: "/website/" })).toBeNull();
    expect(activeAnalyticsToken({ PROD: true, BASE_URL: "/" })).toBeNull();
  });
});

describe("security policy", () => {
  it("allows the inline scripts of the page and nothing external", () => {
    const policy = contentSecurityPolicy('<script>a()</script><script type="application/ld+json">{}</script><script src="/x.js"></script>');
    expect(policy).toContain(createHash("sha256").update("a()").digest("base64"));
    expect(policy.match(/sha256-/g)).toHaveLength(1);
    expect(policy).not.toContain("https:");
  });
  it("adds Cloudflare only when the beacon is on the page", () => {
    expect(contentSecurityPolicy('<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js"></script>')).toContain(
      "https://static.cloudflareinsights.com",
    );
  });
});
