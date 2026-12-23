import { expect, test, type Page } from "@playwright/test";
import { trackErrors } from "./helpers";

/**
 * The custom cursor and the pointer effects. They are for a desktop mouse
 * only: touch screens, high-contrast mode and keyboard users keep the system
 * cursor, and reduced motion turns off the trail and the magnetic pull.
 */

const cursorState = (page: Page) =>
  page.locator(".cursor").evaluate((cursor) => (cursor as HTMLElement).dataset.state);

/** The custom cursor and the gsap it uses load after the page. */
async function moveUntilCursor(page: Page, x: number, y: number) {
  await expect
    .poll(
      async () => {
        await page.mouse.move(x, y);
        await page.mouse.move(x + 2, y + 2);
        return page.evaluate(() => document.documentElement.classList.contains("has-cursor"));
      },
      { timeout: 10_000 },
    )
    .toBe(true);
}

test.describe("pointer effects on a desktop", () => {
  test.skip(({ isMobile }) => isMobile, "Desktop mouse only.");

  test("the custom cursor follows the mouse and reads what is under it", async ({ page }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    const dotShape = page.locator(".cursor-dot-shape");
    await expect(dotShape).toBeHidden();
    await moveUntilCursor(page, 900, 300);
    await expect(dotShape).toBeVisible();
    await expect(dotShape).toHaveCSS("opacity", "1");
    await expect(page.locator(".cursor")).toHaveAttribute("aria-hidden", "true");

    // The dot sits exactly on the pointer.
    await page.mouse.move(640, 420);
    const dot = await page
      .locator("[data-cursor-dot]")
      .evaluate((element) => getComputedStyle(element).transform);
    expect(dot).toBe("matrix(1, 0, 0, 1, 640, 420)");

    // A link on the site; then one that leaves it.
    const explore = page.locator("#home a[data-magnetic]").first();
    await explore.hover();
    await expect.poll(() => cursorState(page)).toBe("link");
    await page.locator('#home a[href*="github.com"]').hover();
    await expect.poll(() => cursorState(page)).toBe("external");
    // A case study.
    await page.locator('a[href^="/projects/"]').first().scrollIntoViewIfNeeded();
    await page.locator('a[href^="/projects/"]').first().hover();
    await expect.poll(() => cursorState(page)).toBe("view");
    await expect(page.locator("[data-cursor-label]")).toHaveText("View project");

    // The system cursor is hidden only while the custom one is drawn.
    expect(await page.evaluate(() => getComputedStyle(document.body).cursor)).toBe("none");
    expect(errors).toEqual([]);
  });

  test("buttons lean a few pixels towards the pointer, and settle back", async ({ page }) => {
    await page.goto("/");
    await moveUntilCursor(page, 900, 300);
    const button = page.locator("#home a[data-magnetic]").first();
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + box.width - 4, box.y + 4, { steps: 6 });
    await expect
      .poll(() =>
        button.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).e),
      )
      .toBeGreaterThan(2);
    const shift = await button.evaluate((element) => {
      const matrix = new DOMMatrix(getComputedStyle(element).transform);
      return Math.hypot(matrix.e, matrix.f);
    });
    expect(shift).toBeLessThanOrEqual(6 * Math.SQRT2 + 0.01);

    await page.mouse.move(900, 300, { steps: 6 });
    await expect
      .poll(() =>
        button.evaluate((element) => new DOMMatrix(getComputedStyle(element).transform).e),
      )
      .toBeCloseTo(0, 1);
  });

  test("a card catches the light where the pointer is", async ({ page }) => {
    await page.goto("/#about");
    const panel = page.locator("#about .panel").first();
    await expect(panel).toBeInViewport();
    await moveUntilCursor(page, 900, 300);
    await panel.hover({ position: { x: 40, y: 40 } });
    await expect(panel).toHaveAttribute("data-glow", "");
    await page.mouse.move(5, 5);
    await expect(panel).not.toHaveAttribute("data-glow", "");
  });

  test("with reduced motion the ring has no trail and buttons stay put", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await moveUntilCursor(page, 900, 300);
    await page.mouse.move(700, 500);
    await expect
      .poll(() =>
        page.locator("[data-cursor-ring]").evaluate((ring) => getComputedStyle(ring).transform),
      )
      .toBe("matrix(1, 0, 0, 1, 700, 500)");
    const button = page.locator("#home a[data-magnetic]").first();
    const box = (await button.boundingBox())!;
    await page.mouse.move(box.x + box.width - 4, box.y + 4, { steps: 4 });
    await page.waitForTimeout(400);
    expect(await button.evaluate((element) => getComputedStyle(element).transform)).toBe("none");
  });

  test("high-contrast mode keeps the system cursor", async ({ page }) => {
    await page.emulateMedia({ forcedColors: "active" });
    await page.goto("/");
    await page.mouse.move(900, 300);
    await page.mouse.move(920, 320);
    await page.waitForTimeout(800);
    expect(
      await page.evaluate(() => document.documentElement.classList.contains("has-cursor")),
    ).toBe(false);
    await expect(page.locator(".cursor-dot-shape")).toBeHidden();
  });
});

test.describe("pointer effects on a touch screen", () => {
  test.skip(({ isMobile }) => !isMobile, "Touch only.");

  test("draws no custom cursor and keeps native behaviour", async ({ page }) => {
    await page.goto("/");
    await page.locator("#main").tap({ position: { x: 40, y: 200 } });
    await page.waitForTimeout(600);
    expect(
      await page.evaluate(() => document.documentElement.classList.contains("has-cursor")),
    ).toBe(false);
    await expect(page.locator(".cursor-dot-shape")).toBeHidden();
    await expect(page.locator(".pointer-spot")).toHaveCSS("opacity", "0");
  });
});
