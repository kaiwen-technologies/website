/** Runs Lighthouse on the production build. Usage: node scripts/lighthouse.ts [--desktop] [paths...] */
import { chromium } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import lighthouse, { desktopConfig } from "lighthouse";
import { serve } from "./serve.ts";

const args = process.argv.slice(2);
const desktop = args.includes("--desktop");
const chosen = args.filter((arg) => arg !== "--desktop");
const paths = chosen.length > 0 ? chosen : ["", "products/", "products/agent/", "products/ui/", "tr/"];
const goals = { performance: 95, accessibility: 100, "best-practices": 95, seo: 100 };

const sitePort = desktop ? 4331 : 4330;
const debugPort = desktop ? 9333 : 9332;
const server = await serve({ port: sitePort });
const browser = await chromium.launch({ args: [`--remote-debugging-port=${debugPort}`] });
await mkdir("reports", { recursive: true });
let failed = false;
// One at a time: parallel runs would slow each other down and spoil the numbers.
for (const path of paths) {
  const run = async () => {
    const result = await lighthouse(
      `http://127.0.0.1:${sitePort}/${path}`,
      { port: debugPort, output: "html", logLevel: "error" },
      desktop ? desktopConfig : undefined,
    );
    if (!result) throw new Error(`No result for /${path}`);
    return result;
  };
  const speed = (result: Awaited<ReturnType<typeof run>>) => Math.round((result.lhr.categories.performance?.score ?? 0) * 100);
  const runs = [await run()];
  // Other work on the computer lowers the speed score. A low one is measured twice more and the median counts.
  if (speed(runs[0]!) < goals.performance) {
    runs.push(await run(), await run());
    console.log(`/${path}: performance ${runs.map(speed).join(", ")}, using the median`);
    runs.sort((a, b) => speed(a) - speed(b));
  }
  const result = runs[Math.floor(runs.length / 2)]!;
  const { categories, audits } = result.lhr;
  const scores = Object.keys(goals).map((id) => [id, Math.round((categories[id]?.score ?? 0) * 100)] as const);
  const value = (id: string) => audits[id]?.displayValue ?? "?";
  console.log(
    `/${path} ${desktop ? "desktop" : "mobile"}: ${scores.map(([id, score]) => `${id} ${score}`).join(", ")}. LCP ${value("largest-contentful-paint")}, CLS ${value("cumulative-layout-shift")}, TBT ${value("total-blocking-time")}, ${value("total-byte-weight")}`,
  );
  for (const audit of Object.values(audits))
    if (audit.score !== null && audit.score < 0.9 && audit.scoreDisplayMode !== "informative")
      console.log(`  ${audit.id}: ${audit.displayValue ?? audit.title}`);
  if (scores.some(([id, score]) => score < goals[id as keyof typeof goals])) failed = true;
  await writeFile(`reports/lighthouse-${desktop ? "desktop" : "mobile"}-${path.replaceAll("/", "-") || "home"}.html`, result.report as string);
}
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
