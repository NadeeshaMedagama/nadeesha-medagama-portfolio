import { expect, test } from "@playwright/test";

test.describe("keyboard and interaction", () => {
  test("the first Tab stop is the skip link, and it moves focus to the content", async ({
    page,
    isMobile,
  }) => {
    test.skip(isMobile, "Keyboard-only check");
    await page.goto("/");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(page.locator("main#main")).toBeFocused();
  });

  test("the theme toggle switches to dark, and the choice survives a reload", async ({ page }) => {
    await page.goto("/");
    const html = page.locator("html");
    await expect(html).not.toHaveAttribute("data-theme", "dark");

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(html).toHaveAttribute("data-theme", "dark");

    await page.reload();
    await expect(html).toHaveAttribute("data-theme", "dark");
    await expect(page.getByRole("button", { name: "Switch to light theme" })).toBeVisible();

    await page.getByRole("button", { name: "Switch to light theme" }).click();
    await expect(html).toHaveAttribute("data-theme", "light");
  });

  test("the mobile menu opens, traps focus, closes on Escape and returns focus", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "The menu button only shows on small screens");
    await page.goto("/");
    const menuButton = page.getByRole("button", { name: "Menu" });
    await menuButton.click();

    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
    await expect(dialog.getByRole("link", { name: "Education" })).toBeVisible();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(menuButton).toBeFocused();
  });

  test("choosing a section in the mobile menu closes it and goes there", async ({
    page,
    isMobile,
  }) => {
    test.skip(!isMobile, "The menu button only shows on small screens");
    await page.goto("/");
    await page.getByRole("button", { name: "Menu" }).click();
    const dialog = page.getByRole("dialog", { name: "Site menu" });
    await dialog.getByRole("link", { name: "Writing" }).click();

    await expect(dialog).toBeHidden();
    await expect(page).toHaveURL(/#writing$/);
    await expect(page.locator("#writing-heading")).toBeInViewport();
  });

  test("the desktop navigation marks the section in view", async ({ page, isMobile }) => {
    test.skip(isMobile, "The full navigation only shows on large screens");
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/#skills");
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Skills" })).toHaveAttribute("aria-current", "true");
  });
});
