import { expect, test } from "@playwright/test";
import { loadRecords } from "../../scripts/records.ts";

/** The first search loads and compiles the index. Firefox needs up to two seconds alone, and more beside other browsers. */
const firstSearch = { timeout: 15_000 };

test("search finds a product with the keyboard alone", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  const input = page.getByRole("combobox");
  await expect(input).toBeFocused();
  await input.fill("quantization");
  await expect(page.getByRole("option").first()).toBeVisible(firstSearch);
  await expect(page.getByRole("option", { selected: true })).toHaveCount(1);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("option").first()).toContainText(/quantization/i);
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/quantization|research/);
});

test("search in Turkish returns Turkish pages, reports no result and gives focus back", async ({ page }) => {
  await page.goto("/tr/");
  const button = page.locator("[data-search-open]:visible").first();
  await button.click();
  await page.getByRole("combobox").fill("gizlilik");
  await expect(page.getByRole("option").first()).toHaveAttribute("href", /\/tr\//, firstSearch);
  await page.getByRole("combobox").fill("zzqqxxyy");
  await expect(page.getByRole("dialog").getByRole("status")).toContainText("zzqqxxyy");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(button).toBeFocused();
});

test("the theme choice survives a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const root = page.locator("html");
  const toggle = page.locator("[data-theme-toggle]");
  await expect(root).not.toHaveClass(/dark/);
  await toggle.click();
  await toggle.click();
  await expect(root).toHaveClass(/dark/);
  await page.reload();
  await expect(root).toHaveClass(/dark/);
  await toggle.click();
  await expect(root).not.toHaveClass(/dark/);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(root).toHaveClass(/dark/);
});

test("the styled select list opens and takes a choice", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "other browsers open the system list, which a test cannot click");
  await page.goto("/products/");
  const select = page.getByLabel("Platform");
  await select.click();
  await page.getByRole("option", { name: "macOS" }).click();
  await expect(select).toHaveValue("macos");
  await expect(page).toHaveURL(/platform=macos/);
});

test("filters narrow the list, live in the address and can be cleared", async ({ page }) => {
  await page.goto("/products/");
  const items = page.locator("[data-product]:visible");
  const all = await items.count();
  const desktop = await page.locator("[data-product][data-category=desktop]").count();
  expect(desktop).toBeLessThan(all);
  await page.getByLabel("Category").selectOption("desktop");
  await expect(items).toHaveCount(desktop);
  await expect(page).toHaveURL(/category=desktop/);
  await page.reload();
  await expect(items).toHaveCount(desktop);
  await page.getByLabel("Platform").selectOption("python");
  await expect(items).toHaveCount(0);
  await page.locator("[data-filter-clear]").click();
  await expect(items).toHaveCount(all);
});

test("copy puts the exact command on the clipboard", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test read the clipboard.");
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/products/agent/");
  const button = page.locator("[data-copy]").first();
  const expected = await button.getAttribute("data-copy");
  await button.click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(expected);
});

test("the menu on a phone traps focus, closes with Escape and changes language in place", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 700 });
  await page.goto("/products/notify/");
  await page.locator("[data-menu-open]").click();
  const menu = page.locator("dialog[data-menu]");
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(page.locator("[data-menu-open]")).toBeFocused();
  await page.locator('header a[hreflang="tr"]').first().click();
  await expect(page).toHaveURL(/\/tr\/products\/notify\/$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "tr");
});

test("the contact form asks for a message and stores nothing", async ({ page }) => {
  await page.goto("/contact/");
  await page.getByRole("button", { name: "Open in mail app" }).click();
  await expect(page.getByLabel("Message")).toBeFocused();
  await expect(page.getByLabel("Message")).toHaveAttribute("aria-invalid", "true");
  await page.getByLabel("Message").fill("Hello");
  await expect(page.locator("#message-status")).toBeEmpty();
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
});

test("the Kaiwen UI example runs as a real component", async ({ page }) => {
  await page.goto("/products/ui/");
  const approve = page.locator("astro-island").getByRole("button", { name: "Approve" });
  await approve.scrollIntoViewIfNeeded();
  await expect(page.locator("astro-island[ssr]")).toHaveCount(0);
  await approve.click();
  await expect(approve).toBeHidden();
});

test("addresses of the earlier site still lead somewhere", async ({ page }) => {
  await page.goto("/en/projects/");
  await expect(page).toHaveURL(/\/products\/$/);
  await page.goto("/#/projects");
  await expect(page).toHaveURL(/\/products\/$/);
  await page.goto("/tr/projects/kallor/privacy/");
  await expect(page).toHaveURL(/kallor-privacy-policy\.html$/);
  for (const file of ["/app-ads.txt", "/privacy-policy.html", "/delete-data.html"]) expect((await page.request.get(file)).status()).toBe(200);
});

test("downloads point at files of the project's own GitHub release", async ({ page }) => {
  await page.goto("/downloads/");
  const links = page.locator('main a[href$=".exe"]');
  expect(await links.count()).toBeGreaterThanOrEqual(2);
  const { products } = await loadRecords();
  const sources = products
    .filter(({ visibility }) => visibility === "published")
    .map(({ repository }) => `https://github.com/${repository.owner}/${repository.name}/releases/download/`);
  for (const link of await links.all()) {
    const target = await link.getAttribute("href");
    expect(
      sources.some((source) => target?.startsWith(source)),
      target ?? "",
    ).toBe(true);
  }
});

test("a missing page answers 404 in both languages", async ({ page }) => {
  const response = await page.goto("/no/such/page/");
  expect(response!.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('main [lang="tr"]')).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("content, navigation and downloads still work", async ({ page }) => {
    await page.goto("/products/");
    await expect(page.locator("[data-product]").first()).toBeVisible();
    await expect(page.locator("[data-product][hidden]")).toHaveCount(0);
    await expect(page.locator("[data-filters]")).toBeHidden();
    await page.goto("/contact/");
    await expect(page.locator('main a[href^="mailto:support@"]')).toBeVisible();
    await expect(page.locator("[data-compose]")).toBeHidden();
  });
});
