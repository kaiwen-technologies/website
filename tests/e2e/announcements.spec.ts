import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

/** Runs against dist-samples, which is built with tests/fixtures/announcements. */
test.use({ baseURL: "http://127.0.0.1:4322" });

const shown = (page: Page) => page.locator("[data-announcement]").evaluateAll((items) => items.map((item) => (item as HTMLElement).dataset.announcement));

test("shows active entries in order and leaves the others out of the page", async ({ page }) => {
  for (const path of ["/", "/tr/"]) {
    const html = await (await page.goto(path))!.text();
    expect(await shown(page)).toEqual(["highlight-first", "update-event", "update-product", "update-roadmap"]);
    expect(html).not.toMatch(/highlight-second|off-(draft|stopped|later|over)/);
  }
  await page.goto("/about/");
  expect(await shown(page)).toEqual(["studio-picture", "studio-review"]);
});

test("speaks the language of the page and links inside it", async ({ page }) => {
  await page.goto("/tr/");
  await expect(page.getByRole("heading", { name: "Örnek duyuru" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Tüm ürünler" })).toHaveAttribute("href", "/tr/products/");
  await expect(page.getByRole("link", { name: "Kaiwen UI sayfası" })).toHaveAttribute("href", "/tr/products/ui/");
  await expect(page.locator('[data-announcement="update-event"] time')).toHaveText("1 Mayıs 2030");
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sample highlight" })).toBeVisible();
  await expect(page.getByRole("link", { name: "All products" })).toHaveAttribute("href", "/products/");
});

test("removes what has ended although the page is older, without a jump", async ({ page, browserName }) => {
  await page.clock.setFixedTime(new Date("2090-01-01T00:00:00Z"));
  for (const path of ["/", "/tr/about/"]) {
    await page.goto(path);
    expect(await shown(page)).toEqual([]);
  }
  await expect(page.getByRole("heading", { name: "Stüdyodan" })).toHaveCount(0);
  await page.goto("/");
  if (browserName === "chromium") {
    const shift = await page.evaluate(
      () =>
        new Promise<number>((resolve) => {
          let total = 0;
          new PerformanceObserver((list) => {
            for (const entry of list.getEntries()) total += (entry as PerformanceEntry & { value: number }).value;
          }).observe({ type: "layout-shift", buffered: true });
          setTimeout(() => resolve(total), 500);
        }),
    );
    expect(shift).toBeLessThan(0.05);
  }
  await page.clock.setFixedTime(new Date("2089-12-31T23:59:59Z"));
  await page.goto("/");
  expect(await shown(page)).toHaveLength(4);
});

test("works without JavaScript", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4322/");
  await expect(page.getByRole("heading", { name: "Sample highlight" })).toBeVisible();
  await context.close();
});

test("the links can be reached with the keyboard", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari skips links with Tab unless the user turns it on");
  await page.goto("/");
  const link = page.getByRole("link", { name: "All products" });
  for (let presses = 0; presses < 40 && !(await link.evaluate((item) => item === document.activeElement)); presses++) await page.keyboard.press("Tab");
  await expect(link).toBeFocused();
});

for (const path of ["/", "/tr/", "/about/", "/tr/about/"])
  test(`${path} fits every width in both themes and has no accessibility violations`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "layout and accessibility rules do not depend on the engine");
    const problems: string[] = [];
    page.on("console", (message) => ["error", "warning"].includes(message.type()) && problems.push(message.text()));
    for (const colorScheme of ["light", "dark"] as const) {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      for (const width of [320, 375, 768, 1024, 1440, 1920]) {
        await page.setViewportSize({ width, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}`).toBeLessThanOrEqual(0);
      }
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0]!.target}`)).toEqual([]);
    }
    expect(problems).toEqual([]);
  });
