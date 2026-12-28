import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";

/** Every page in the sitemap, plus the error page. */
const paths = [...readFileSync("dist/sitemap.xml", "utf8").matchAll(/<loc>https:\/\/kaiwen\.com\.tr(.*?)<\/loc>/g)]
  .map(([, path]) => path!)
  .concat("/404.html");
const viewports = [
  [320, 700],
  [375, 812],
  [390, 844],
  [768, 1024],
  [844, 390],
  [1024, 768],
  [1440, 900],
  [1920, 1080],
] as const;

const watch = (page: Page, baseURL: string) => {
  const problems: string[] = [];
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && problems.push(message.text()));
  page.on("pageerror", (error) => problems.push(error.message));
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on(
    "request",
    (request) => !/^(data|blob):/.test(request.url()) && new URL(request.url()).origin !== baseURL && problems.push(`external: ${request.url()}`),
  );
  return problems;
};

for (const path of paths) {
  test(`${path} fits every width and logs nothing`, async ({ page, baseURL }) => {
    const problems = watch(page, baseURL!);
    await page.goto(path, { waitUntil: "load" });
    for (const [width, height] of viewports) {
      await page.setViewportSize({ width, height });
      const { overflow, small } = await page.evaluate(() => ({
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // WCAG 2.5.8 asks for 24 by 24. Links inside a sentence are exempt.
        small: [...document.querySelectorAll<HTMLElement>("a, button, select, summary")]
          .filter(
            (item) =>
              item.checkVisibility() && !item.closest("p, li > a, svg") && !item.classList.contains("sr-only") && !item.className.toString().includes("skip"),
          )
          .filter((item) => item.getBoundingClientRect().height < 24 && getComputedStyle(item).display !== "inline")
          .map((item) => item.outerHTML.slice(0, 120)),
      }));
      expect(overflow, `overflow at ${width}`).toBeLessThanOrEqual(0);
      expect(small, `small targets at ${width}`).toEqual([]);
    }
    expect(problems).toEqual([]);
  });

  for (const colorScheme of ["light", "dark"] as const) {
    test(`${path} has no accessibility violations in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: "reduce" });
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(
        violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => `${node.target} ${node.failureSummary?.split("\n")[1] ?? ""}`).join(" | ")}`),
      ).toEqual([]);
    });
  }
}

test("open dialogs have no accessibility violations", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill("agent");
  await expect(page.getByRole("option").first()).toBeVisible();
  expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id} ${nodes[0]!.html}`)).toEqual([]);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 375, height: 700 });
  await page.locator("[data-menu-open]").click();
  expect((await new AxeBuilder({ page }).analyze()).violations.map(({ id, nodes }) => `${id} ${nodes[0]!.html}`)).toEqual([]);
});

test("late scripts do not move the page", async ({ page }) => {
  await page.route("**/*.js", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    await route.continue();
  });
  for (const path of ["/", "/products/", "/tr/contact/"]) {
    await page.goto(path);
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
    expect(shift, path).toBeLessThan(0.05);
  }
});

test("the first Tab reaches the skip link and focus is visible", async ({ page }) => {
  await page.goto("/products/");
  await page.keyboard.press("Tab");
  const skip = page.locator(":focus");
  await expect(skip).toHaveAttribute("href", "#content");
  await expect(skip).toBeInViewport();
  await page.keyboard.press("Enter");
  await expect(page.locator("#content")).toBeFocused();
});

test("text can grow to 200 percent without a sideways scroll", async ({ page }) => {
  for (const path of ["/", "/products/agent/", "/tr/contact/"]) {
    await page.setViewportSize({ width: 640, height: 800 });
    await page.goto(path);
    await page.addStyleTag({ content: "html{font-size:200%}" });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
});

test("reduced motion removes the animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const longest = await page.evaluate(() =>
    Math.max(0, ...document.getAnimations().map((animation) => Number(animation.effect?.getComputedTiming().duration ?? 0))),
  );
  expect(longest).toBeLessThanOrEqual(10);
});
