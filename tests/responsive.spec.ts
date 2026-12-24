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

  test("the More projects cards stay clear of the archive", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("experience", "standard"));
    await page.goto("/");
    const projects = page.locator("#projects");
    const last = projects.getByRole("article", { name: "AWS and Kubernetes labs" });
    const archive = projects.getByRole("heading", { name: "Archive", exact: true });
    await expect(last).toBeVisible();

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const archiveTop = (await archive.boundingBox())!.y;
      for (const card of await projects.getByRole("article").all()) {
        const box = (await card.boundingBox())!;
        expect(box.y + box.height, `${width}px: a card's bottom edge`).toBeLessThan(archiveTop);
      }
    }
  });

  // Safari draws frosted or animated elements inside CSS columns in the wrong
  // column (NovaLearn landed behind the archive), though it reports the right
  // position for them. Chrome does not, so this checks for the cause instead.
  test("no card is laid out with CSS columns", async ({ page }) => {
    await page.goto("/");
    const inColumns = await page.locator(".panel, [data-reveal]").evaluateAll((elements) =>
      elements
        .filter((element) => {
          for (let node = element.parentElement; node; node = node.parentElement) {
            const { columnCount, columnWidth } = getComputedStyle(node);
            if (columnCount !== "auto" || columnWidth !== "auto") return true;
          }
          return false;
        })
        .map((element) => element.textContent!.trim().slice(0, 40)),
    );
    expect(inColumns).toEqual([]);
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
