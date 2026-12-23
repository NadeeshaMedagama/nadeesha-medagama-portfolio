import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function audit(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    help: violation.help,
    targets: violation.nodes.slice(0, 5).map((node) => node.target.join(" ")),
  }));
}

const PAGES = ["/", "/projects/devchoreo/", "/projects/sri-ko-lms/", "/projects/adaptui/", "/404/"];

test.describe("accessibility (WCAG 2.2 AA, axe)", () => {
  for (const path of PAGES) {
    test(`${path} in the light theme`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      expect(await audit(page)).toEqual([]);
    });

    test(`${path} in the dark theme`, async ({ page }) => {
      await page.addInitScript(() => localStorage.setItem("theme", "dark"));
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
      expect(await audit(page)).toEqual([]);
    });
  }

  test("the open mobile menu", async ({ page, isMobile }) => {
    test.skip(!isMobile, "The menu button only shows on small screens");
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    await expect(page.getByRole("dialog", { name: "Site menu" })).toBeVisible();
    expect(await audit(page)).toEqual([]);
  });
});
