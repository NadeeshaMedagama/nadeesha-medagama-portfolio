import { expect, test } from "@playwright/test";
import { WIDTHS, horizontalOverflow } from "./helpers";

const PAGES = [
  "/",
  "/projects/devchoreo/",
  "/projects/sri-ko-lms/",
  "/projects/adaptive-tasks-k8s/",
  "/404/",
];

test.describe("responsive layout", () => {
  test.skip(({ isMobile }) => isMobile, "Widths are set explicitly below");

  for (const width of WIDTHS) {
    test(`nothing overflows sideways at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      for (const path of PAGES) {
        await page.goto(path);
        expect(await horizontalOverflow(page), `${path} at ${width}px`).toBe(0);
      }
    });
  }

  test("the full navigation shows from 1024px and the menu button below it", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await expect(page.getByRole("navigation", { name: "Main" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Menu" })).toBeHidden();

    await page.setViewportSize({ width: 768, height: 900 });
    await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
  });

  test("touch targets in the masthead are at least 44px", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    for (const name of ["Menu", "Switch to dark theme"]) {
      const box = await page.getByRole("button", { name }).boundingBox();
      expect(box!.height, name).toBeGreaterThanOrEqual(44);
      expect(box!.width, name).toBeGreaterThanOrEqual(44);
    }
  });
});
