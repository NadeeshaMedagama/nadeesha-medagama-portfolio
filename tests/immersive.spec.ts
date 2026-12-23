import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { HOME_SECTIONS, trackErrors } from "./helpers";

/**
 * The immersive view: the 3D world behind the home page, driven by scroll.
 * Each test checks behaviour a visitor would notice: the scene appears, it
 * follows the scroll both ways, the view switch sticks, and anyone who cannot
 * or would rather not have the 3D world gets the standard view.
 */

type Debug = { story: number; target: number; beats: string[] };

/** The scene's own report of where the story is (see Stage.tsx). */
function debug(page: Page): Promise<Debug | null> {
  return page.evaluate(() => {
    const hooks = (window as unknown as { __immersive?: Record<string, () => unknown> })
      .__immersive;
    if (!hooks) return null;
    return {
      story: hooks.story!() as number,
      target: hooks.target!() as number,
      beats: hooks.beats!() as string[],
    };
  });
}

async function waitForWorld(page: Page) {
  // Phones and tablets start the scene on the first interaction, once the page
  // has settled: keep pressing a key that does nothing until it is there.
  await expect
    .poll(
      async () => {
        await page.keyboard.press("Shift");
        return page.locator(".world[data-ready]").count();
      },
      { timeout: 20_000, intervals: [250, 500, 1000] },
    )
    .toBe(1);
  await expect(page.locator(".world canvas")).toHaveCount(1);
}

/** Waits until the camera has caught up with the scroll, and returns where it settled. */
async function settledStory(page: Page): Promise<Debug> {
  await expect
    .poll(
      async () => {
        const state = await debug(page);
        return state ? Math.abs(state.story - state.target) < 0.02 : false;
      },
      { timeout: 10_000 },
    )
    .toBe(true);
  return (await debug(page))!;
}

/** Two frames: long enough for the page to read a new scroll position. */
function nextFrames(page: Page) {
  return page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  );
}

async function scrollToSection(page: Page, id: string) {
  await page.evaluate((target) => {
    const element = document.getElementById(target)!;
    window.scrollTo({
      top: element.getBoundingClientRect().top + window.scrollY,
      behavior: "instant",
    });
  }, id);
  // Otherwise the first check can see the old position, already "settled".
  await nextFrames(page);
}

test.describe("immersive view", () => {
  test("is the default with motion allowed, and renders the 3D world without errors", async ({
    page,
  }) => {
    const errors = trackErrors(page);
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-experience", "immersive");
    await waitForWorld(page);
    // The canvas is decoration: hidden from assistive technology, never in the way of a click.
    await expect(page.locator(".world")).toHaveAttribute("aria-hidden", "true");
    expect(
      await page
        .locator(".world canvas")
        .evaluate((canvas) => getComputedStyle(canvas).pointerEvents),
    ).toBe("none");
    expect(errors).toEqual([]);
  });

  test("every chapter is a stop on the camera's path, in page order", async ({ page }) => {
    await page.goto("/");
    await waitForWorld(page);
    const { beats } = (await debug(page))!;
    expect(beats[0]).toBe("hero-start");
    expect(beats.at(-1)).toBe("contact");
    for (const id of ["about", "skills", "research", "education", "writing"]) {
      expect(beats, id).toContain(id);
    }
    expect(beats.filter((beat) => beat.startsWith("experience-")).length).toBeGreaterThan(0);
    expect(beats.filter((beat) => beat.startsWith("project-")).length).toBeGreaterThan(0);
  });

  test("the camera follows the scroll forwards and back, and lands in the same place", async ({
    page,
  }) => {
    await page.goto("/");
    await waitForWorld(page);
    const start = await settledStory(page);
    expect(start.story).toBeLessThan(0.05);

    await scrollToSection(page, "skills");
    const atSkills = await settledStory(page);
    expect(atSkills.story).toBeGreaterThan(start.story + 3);

    await scrollToSection(page, "contact");
    const atContact = await settledStory(page);
    expect(atContact.story).toBeGreaterThan(atSkills.story);

    // Reversible and deterministic: back at Skills, the story is where it was.
    await scrollToSection(page, "skills");
    const back = await settledStory(page);
    expect(Math.abs(back.story - atSkills.story)).toBeLessThan(0.05);

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await nextFrames(page);
    expect((await settledStory(page)).story).toBeLessThan(0.05);
  });

  test("the scene holds steady while the page is still, with no shaking", async ({ page }) => {
    await page.goto("/");
    await waitForWorld(page);

    for (const id of ["home", "projects"]) {
      await scrollToSection(page, id);
      await settledStory(page);
      // The camera's idle drift is slow (well under 0.01 units a frame, even
      // with long frames). Shaking shows up as large jumps between frames.
      const largestStep = await page.evaluate(
        () =>
          new Promise<number>((done) => {
            const camera = (window as unknown as { __immersive: { camera: () => number[] } })
              .__immersive.camera;
            let last = camera();
            let largest = 0;
            let frames = 0;
            const sample = () => {
              const now = camera();
              largest = Math.max(
                largest,
                Math.hypot(now[0]! - last[0]!, now[1]! - last[1]!, now[2]! - last[2]!),
              );
              last = now;
              if (++frames < 40) requestAnimationFrame(sample);
              else done(largest);
            };
            requestAnimationFrame(sample);
          }),
      );
      expect(largestStep, `camera step per frame at ${id}`).toBeLessThan(0.01);
    }
  });

  test("links to a chapter land on it, and the navigation marks it", async ({ page, isMobile }) => {
    await page.goto("/#research");
    await expect(page.locator("#research-heading")).toBeInViewport({ timeout: 10_000 });
    if (!isMobile) {
      const nav = page.getByRole("navigation", { name: "Main" });
      await expect(nav.getByRole("link", { name: "Research" })).toHaveAttribute(
        "aria-current",
        "true",
      );
    }
  });

  test("the standard view can be chosen, keeps the same content, and is remembered", async ({
    page,
    isMobile,
  }) => {
    await page.goto("/");
    await waitForWorld(page);
    if (isMobile) {
      await page.getByRole("button", { name: "Menu" }).click();
      await page
        .getByRole("dialog", { name: "Site menu" })
        .getByRole("button", { name: "Switch to standard view" })
        .click();
    } else {
      await page
        .locator("header.lg\\:flex")
        .getByRole("button", { name: "Switch to standard view" })
        .click();
    }
    await expect(page.locator("html")).toHaveAttribute("data-experience", "standard");
    await expect(page.locator(".world canvas")).toHaveCount(0);
    await expect(page.locator(".world")).toBeHidden();
    for (const id of HOME_SECTIONS) await expect(page.locator(`#${id}`)).toHaveCount(1);

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-experience", "standard");
    await expect(page.locator(".world canvas")).toHaveCount(0);

    // And back again.
    await page
      .locator("footer")
      .getByRole("button", { name: "Switch to immersive 3D view" })
      .click();
    await expect(page.locator("html")).toHaveAttribute("data-experience", "immersive");
    await waitForWorld(page);
  });

  test("reduced motion gets the standard view, with no 3D world loaded", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-experience", "standard");
    await page.waitForTimeout(2500);
    await expect(page.locator(".world")).toBeHidden();
    expect(await page.locator("canvas").count()).toBe(0);
  });

  test("without WebGL the page falls back to the standard view, error-free", async ({ page }) => {
    const errors = trackErrors(page);
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (
        this: HTMLCanvasElement,
        type: string,
        ...rest: unknown[]
      ) {
        if (type.startsWith("webgl")) return null;
        return (original as (...args: unknown[]) => RenderingContext | null).call(
          this,
          type,
          ...rest,
        );
      } as typeof original;
    });
    await page.goto("/");
    await expect(page.locator("html")).toHaveAttribute("data-experience", "standard");
    await page.waitForTimeout(2000);
    await expect(page.locator(".world canvas")).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("content reached with the keyboard is never left invisible", async ({ page, isMobile }) => {
    test.skip(isMobile, "Keyboard travel is checked on the desktop layout");
    await page.goto("/");
    await waitForWorld(page);
    // A link far down the page, not yet revealed by scrolling.
    const link = page.locator("#education a").first();
    await link.focus();
    await expect
      .poll(() =>
        link.evaluate((element) => {
          let node: Element | null = element;
          let opacity = 1;
          while (node) {
            opacity *= Number(getComputedStyle(node).opacity);
            node = node.parentElement;
          }
          return opacity;
        }),
      )
      .toBeGreaterThan(0.95);
  });

  for (const theme of ["light", "dark"] as const) {
    test(`passes axe (WCAG 2.2 AA) in the ${theme} theme`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
      await page.goto("/");
      await waitForWorld(page);
      // Scroll through once so every panel has been revealed, then audit.
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 700) {
        await page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
        await page.waitForTimeout(40);
      }
      await page.waitForTimeout(1200);
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        results.violations.map((violation) => ({
          id: violation.id,
          targets: violation.nodes.slice(0, 5).map((node) => node.target.join(" ")),
        })),
      ).toEqual([]);
    });
  }
});
