import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";

/**
 * scripts/check-live.mjs is what the Deploy production check runs against the
 * live site after Vercel deploys it. Here it runs against the test server.
 */
test.describe("live check", () => {
  test.skip(({ isMobile }) => isMobile, "HTTP checks only");

  test("passes against the preview server", async ({ baseURL }) => {
    const { stdout } = await promisify(execFile)("node", ["scripts/check-live.mjs", baseURL!]);
    expect(stdout).toMatch(/All \d+ checks passed/);
  });

  test("fails when the canonical address is wrong", async ({ baseURL }) => {
    const run = promisify(execFile)("node", [
      "scripts/check-live.mjs",
      baseURL!,
      "--site-url",
      "https://example.com",
    ]);
    await expect(run).rejects.toMatchObject({ code: 1 });
  });
});
