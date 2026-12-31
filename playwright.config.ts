import { defineConfig, devices } from "@playwright/test";

/** Tests run against the production build and a second one with sample announcements. Run `pnpm build && pnpm build:samples` first. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 4 : 6,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "line",
  use: { baseURL: "http://127.0.0.1:4321", trace: "retain-on-failure" },
  webServer: [
    { command: "node scripts/serve.ts --port 4321", url: "http://127.0.0.1:4321", reuseExistingServer: false },
    { command: "node scripts/serve.ts --port 4322 --dir dist-samples", url: "http://127.0.0.1:4322", reuseExistingServer: false },
  ],
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // The other engines run the behavior tests. Layout and accessibility rules do not depend on the engine.
    { name: "firefox", use: { ...devices["Desktop Firefox"] }, testMatch: /(behavior|announcements)\.spec/ },
    { name: "webkit", use: { ...devices["Desktop Safari"] }, testMatch: /(behavior|announcements)\.spec/ },
  ],
});
