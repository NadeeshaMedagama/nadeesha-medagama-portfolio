import { readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { logoSvg } from "../src/lib/brand";

test.describe("logo", () => {
  test("the icon files are up to date with the vector logo", ({ isMobile }) => {
    test.skip(isMobile, "file check");
    // `npm run images` writes it; a stale file means the script was not rerun.
    expect(readFileSync("src/app/icon.svg", "utf8")).toBe(
      logoSvg({ version: "solid", shape: "circle" }),
    );
  });

  test("sits beside the name and shows the version the screen can render", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    const header = page.locator(isMobile ? "header.lg\\:hidden" : "header.lg\\:flex");
    const home = header.getByRole("link", { name: /Nadeesha Medagama/ }).first();
    const logo = home.locator("svg");
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("aria-hidden", "true");
    await expect(home.locator("img")).toHaveCount(0);

    // Desktop runs at 1x: the solid N. The phone at 2.6x: the outlined original.
    const ratio = await page.evaluate(() => window.devicePixelRatio);
    const shown = ratio >= 2 ? ".logo-detail" : ".logo-solid";
    const hidden = ratio >= 2 ? ".logo-solid" : ".logo-detail";
    await expect(logo.locator(shown)).toHaveCSS("display", "inline");
    await expect(logo.locator(hidden)).toHaveCSS("display", "none");
  });
});
