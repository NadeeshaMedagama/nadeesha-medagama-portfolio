import { expect, test, type Page } from "@playwright/test";
import { needsGpu } from "./helpers";

/**
 * Smooth scrolling (Lenis): mouse wheels glide, links to a chapter glide there
 * and still behave like links (address, focus, history), the logo goes back to
 * the top of the home page, touch keeps native scrolling, and reduced motion
 * turns it all off.
 */

const scrollY = (page: Page) => page.evaluate(() => Math.round(window.scrollY));

async function waitForSmoothScroll(page: Page) {
  await expect(page.locator("html")).toHaveClass(/\blenis\b/, { timeout: 10_000 });
  // And for the page to settle: the 3D scene started (its start-up is heavy
  // work that can stall a glide on a busy machine), or the standard view chosen.
  await page.waitForFunction(
    () =>
      document.querySelector(".world[data-ready]") !== null ||
      document.documentElement.dataset.experience === "standard",
    null,
    { timeout: 20_000 },
  );
}

/** The visible link to the home page inside `scope` (the rail, the phone header or the footer). */
const homeLink = (page: Page, scope: "header" | "footer") =>
  page.locator(`${scope} a[href="/"]`).filter({ visible: true }).first();

/** Scrolls well down the home page with the wheel, as a reader would, so Lenis is involved. */
async function wheelDown(page: Page) {
  await page.mouse.move(700, 400);
  for (let i = 0; i < 12; i++) await page.mouse.wheel(0, 500);
  await expect.poll(() => scrollY(page), { timeout: 8_000 }).toBeGreaterThan(2000);
}

test.describe("smooth scrolling", () => {
  test.skip(({ isMobile }) => isMobile, "Wheel and rail are desktop features.");

  test("a wheel notch glides instead of jumping", async ({ page }) => {
    await page.goto("/");
    await waitForSmoothScroll(page);
    await page.mouse.move(700, 400);
    await page.mouse.wheel(0, 400);
    // Sampled frame by frame: it keeps moving for a while, a little less each time.
    const samples = await page.evaluate(
      () =>
        new Promise<number[]>((done) => {
          const out: number[] = [];
          const step = () => {
            out.push(window.scrollY);
            if (out.length < 30) requestAnimationFrame(step);
            else done(out);
          };
          requestAnimationFrame(step);
        }),
    );
    const distinct = new Set(samples.map(Math.round));
    expect(distinct.size).toBeGreaterThan(8);
    expect(samples.at(-1)!).toBeGreaterThan(samples[0]!);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(300);
  });

  test("the 3D camera flies on evenly while the page glides, with no judder", async ({ page }) => {
    await needsGpu(page);
    await page.goto("/");
    await waitForSmoothScroll(page);
    await expect(page.locator(".world[data-ready]")).toHaveCount(1, { timeout: 20_000 });
    await page.mouse.move(900, 400);
    await page.waitForTimeout(1000);

    // Each frame, once it is complete: the browser's frame time and the story
    // position the camera follows.
    const recording = page.evaluate(
      () =>
        new Promise<[number, number][]>((done) => {
          const story = (window as unknown as { __immersive: { story: () => number } }).__immersive
            .story;
          const out: [number, number][] = [];
          const channel = new MessageChannel();
          let time = 0;
          channel.port1.onmessage = () => {
            out.push([time, story()]);
            if (out.length < 150) requestAnimationFrame(frame);
            else done(out);
          };
          const frame = (now: number) => {
            time = now;
            channel.port2.postMessage(0);
          };
          requestAnimationFrame(frame);
        }),
    );
    // A steady stream of small steps, like a trackpad.
    for (let i = 0; i < 60; i++) {
      await page.mouse.wheel(0, 14);
      await page.waitForTimeout(16);
    }
    const frames = await recording;

    // Speed per millisecond of frame time, and how much it changes from one
    // frame to the next. Stepped by an uneven clock, or by the whole-pixel
    // scroll position, it changes by 6 to 7% a frame, which reads as judder;
    // stepped by the screen's frame times it changes by under 2%.
    const speed = frames
      .slice(1)
      .map(([t, s], i) => (s - frames[i]![1]) / Math.max(1, t - frames[i]![0]));
    let change = 0;
    let total = 0;
    let moving = 0;
    for (let i = 1; i < speed.length; i++) {
      if (Math.abs(speed[i]!) < 2e-5) continue;
      change += Math.abs(speed[i]! - speed[i - 1]!);
      total += Math.abs(speed[i]!);
      moving += 1;
    }
    expect(moving).toBeGreaterThan(60);
    expect(change / total, "frame-to-frame change in camera speed").toBeLessThan(0.04);
  });

  test("the chapter rail glides to a chapter, updates the address and moves focus", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForSmoothScroll(page);
    // The scroll position at every frame from here on (frames, not a timer, so
    // a busy machine cannot make a glide look like a jump or the reverse).
    await page.evaluate(() => {
      const positions: number[] = [];
      (window as unknown as { __positions: number[] }).__positions = positions;
      const record = () => {
        positions.push(window.scrollY);
        if (positions.length < 900) requestAnimationFrame(record);
      };
      requestAnimationFrame(record);
    });
    await page.locator('header nav a[href$="#projects"]').first().click();

    await expect(page.locator("#projects-heading")).toBeInViewport();
    await expect
      .poll(() =>
        page.evaluate(() => document.getElementById("projects")!.getBoundingClientRect().top),
      )
      .toBeLessThan(2);
    // A glide, not a jump: it passed through several places on the way.
    const destination = await scrollY(page);
    const positions = await page.evaluate(
      () => (window as unknown as { __positions: number[] }).__positions,
    );
    const onTheWay = new Set(
      positions.filter((y) => y > 1 && y < destination - 50).map((y) => Math.round(y)),
    );
    expect(onTheWay.size, "positions between the start and the chapter").toBeGreaterThan(1);
    expect(new URL(page.url()).hash).toBe("#projects");
    expect(await page.evaluate(() => document.activeElement?.id)).toBe("projects");
    await expect(
      page
        .locator('header nav a[aria-current="true"], header nav a[aria-current="location"]')
        .first(),
    ).toHaveAttribute("href", /#projects$/);
  });

  test("a second click during a glide goes to the new chapter", async ({ page }) => {
    await page.goto("/");
    await waitForSmoothScroll(page);
    await page.locator('header nav a[href$="#contact"]').first().click();
    await page.waitForTimeout(200);
    await page.locator('header nav a[href$="#research"]').first().click();
    // From above or below (the first glide may already have passed it), it settles on Research.
    const offset = () =>
      page.evaluate(() =>
        Math.abs(document.getElementById("research")!.getBoundingClientRect().top),
      );
    await expect.poll(offset).toBeLessThan(2);
    await page.waitForTimeout(400);
    expect(await offset()).toBeLessThan(2);
    expect(new URL(page.url()).hash).toBe("#research");
  });

  test("back to top glides home", async ({ page }) => {
    await page.goto("/#contact");
    await waitForSmoothScroll(page);
    await page.locator('footer a[href="#top"]').click();
    await expect.poll(() => scrollY(page), { timeout: 5_000 }).toBe(0);
  });

  test("the rail's logo glides back to the top of the home page", async ({ page }) => {
    await page.goto("/");
    await waitForSmoothScroll(page);
    await wheelDown(page);
    await homeLink(page, "header").click();
    await expect.poll(() => scrollY(page), { timeout: 5_000 }).toBe(0);
    expect(new URL(page.url()).pathname).toBe("/");
    expect(new URL(page.url()).hash).toBe("");
    // Focus leaves the rail (so it folds away) for the top of the page.
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });

  test("the rail's logo also clears a #chapter from the address", async ({ page }) => {
    await page.goto("/#contact");
    await waitForSmoothScroll(page);
    await expect.poll(() => scrollY(page)).toBeGreaterThan(2000);
    await homeLink(page, "header").click();
    await expect.poll(() => scrollY(page), { timeout: 5_000 }).toBe(0);
    expect(new URL(page.url()).hash).toBe("");
    await page.goBack();
    expect(new URL(page.url()).hash).toBe("#contact");
  });

  test("the footer's logo goes back to the top too", async ({ page }) => {
    await page.goto("/");
    await waitForSmoothScroll(page);
    await homeLink(page, "footer").scrollIntoViewIfNeeded();
    await expect.poll(() => scrollY(page)).toBeGreaterThan(2000);
    await homeLink(page, "footer").click();
    await expect.poll(() => scrollY(page), { timeout: 5_000 }).toBe(0);
  });

  test("from a case study the logo opens the home page at the top", async ({ page }) => {
    await page.goto("/projects/devchoreo/");
    // A case study has no 3D scene to wait for: only the smooth scrolling.
    await expect(page.locator("html")).toHaveClass(/\blenis\b/, { timeout: 10_000 });
    await wheelDown(page);
    await homeLink(page, "header").click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("#home")).toBeVisible();
    await expect.poll(() => scrollY(page), { timeout: 5_000 }).toBe(0);
    expect(await page.evaluate(() => document.activeElement === document.body)).toBe(true);
  });

  test("with reduced motion the logo jumps to the top", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 4000));
    await expect.poll(() => scrollY(page)).toBeGreaterThan(2000);
    await homeLink(page, "header").click();
    await expect.poll(() => scrollY(page), { timeout: 2_000 }).toBe(0);
  });

  test("is off with reduced motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await page.waitForTimeout(1200);
    await expect(page.locator("html")).not.toHaveClass(/\blenis\b/);
    await page.locator('header nav a[href$="#skills"]').first().click();
    await expect(page.locator("#skills-heading")).toBeInViewport();
    expect(new URL(page.url()).hash).toBe("#skills");
  });
});

test.describe("smooth scrolling on a phone", () => {
  test.skip(({ isMobile }) => !isMobile, "Touch only.");

  test("the header's logo goes back to the top of the home page", async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => window.scrollTo(0, 4000));
    await expect.poll(() => scrollY(page)).toBeGreaterThan(2000);
    await homeLink(page, "header").click();
    await expect.poll(() => scrollY(page), { timeout: 5_000 }).toBe(0);
    expect(new URL(page.url()).pathname).toBe("/");
  });

  test("menu links still close the menu and reach the chapter", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: /menu/i }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog).toBeVisible();
    await dialog
      .getByRole("link", { name: /skills/i })
      .first()
      .click();
    await expect(dialog).toBeHidden();
    await expect(page.locator("#skills-heading")).toBeInViewport({ timeout: 5_000 });
    expect(new URL(page.url()).hash).toBe("#skills");
  });
});
