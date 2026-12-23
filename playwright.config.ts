import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests run against the static export in out/, served the way
 * Vercel serves it (scripts/serve.mjs). Build first:
 *
 *   npm run build && npm test
 *
 * On your own machine the tests use the installed Google Chrome, so they need
 * no browser download. In CI, or with PW_CHANNEL set to an empty value, they
 * use the Chromium from `npx playwright install chromium`. PW_CHANNEL can also
 * name another browser channel, such as msedge.
 *
 * GitHub's runners have no GPU: Chromium draws WebGL in software there, so the
 * site shows the standard view and the tests of the 3D world skip (see NO_GPU
 * in tests/helpers.ts). PW_NO_GPU=1 does the same on your own machine:
 *
 *   PW_NO_GPU=1 npm test
 */
const PORT = Number(process.env.PORT) || 4173;
const channel = (process.env.PW_CHANNEL ?? (process.env.CI ? "" : "chrome")) || undefined;
const launchOptions = process.env.PW_NO_GPU
  ? { args: ["--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }
  : {};

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    channel,
    launchOptions,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], channel, launchOptions } },
    { name: "mobile", use: { ...devices["Pixel 7"], channel, launchOptions } },
  ],
  webServer: {
    command: "node scripts/serve.mjs",
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    env: { PORT: String(PORT) },
  },
});
