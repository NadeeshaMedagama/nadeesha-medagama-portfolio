import { expect, test, type Page } from "@playwright/test";
import { CASE_STUDIES } from "./helpers";

const PAGES = ["/", ...CASE_STUDIES.map((slug) => `/projects/${slug}/`)];

async function hrefs(page: Page) {
  return page.locator("a[href]").evaluateAll((links) =>
    links.map((link) => ({
      href: link.getAttribute("href") ?? "",
      target: link.getAttribute("target"),
      rel: link.getAttribute("rel") ?? "",
      text: (link.textContent ?? "").trim(),
    })),
  );
}

test.describe("links", () => {
  // Link checks do not depend on the viewport, so run them once.
  test.skip(({ isMobile }) => isMobile, "Viewport independent");

  test("every internal link resolves, and every anchor exists on its page", async ({
    page,
    request,
  }) => {
    const checked = new Set<string>();
    for (const path of PAGES) {
      await page.goto(path);
      for (const { href } of await hrefs(page)) {
        if (/^(https?:|mailto:)/.test(href)) continue;
        const url = new URL(href, `http://localhost${path}`);
        const key = url.pathname + url.hash;
        if (checked.has(key)) continue;
        checked.add(key);

        const response = await request.get(url.pathname);
        expect(response.status(), `${href} (from ${path})`).toBe(200);

        if (url.hash) {
          const html = await response.text();
          expect(html, `${url.hash} on ${url.pathname} (from ${path})`).toContain(
            `id="${url.hash.slice(1)}"`,
          );
        }
      }
    }
    expect(checked.size).toBeGreaterThan(15);
  });

  test("external links open in a new tab safely and say so", async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      for (const link of await hrefs(page)) {
        if (!/^https?:/.test(link.href)) continue;
        expect(link.target, `${link.href} on ${path}`).toBe("_blank");
        expect(link.rel, `${link.href} on ${path}`).toContain("noopener");
        expect(link.text, `${link.href} on ${path}`).toContain("opens in a new tab");
      }
    }
  });

  test("the footer links Instagram and Facebook, and nothing else on the page does", async ({
    page,
  }) => {
    const personal = {
      Instagram: "https://www.instagram.com/nadeesha_medagama/",
      Facebook: "https://www.facebook.com/nadeesha.medagama/",
    };
    for (const path of PAGES) {
      await page.goto(path);
      const footer = page.locator("footer");
      for (const [name, href] of Object.entries(personal)) {
        const link = footer.getByRole("link", { name: `${name} (opens in a new tab)` });
        await expect(link, `${name} on ${path}`).toHaveAttribute("href", href);
        // Personal profiles stay in the footer: not in the hero, contact or menu.
        expect(
          await page.locator(`a[href*="${new URL(href).hostname}"]`).count(),
          `${name} links on ${path}`,
        ).toBe(1);
      }
    }
  });

  test("no link points at a private or placeholder address", async ({ page }) => {
    for (const path of PAGES) {
      await page.goto(path);
      for (const { href } of await hrefs(page)) {
        expect(href, `on ${path}`).not.toMatch(
          /example\.com|localhost|127\.0\.0\.1|^#$|^$|javascript:/,
        );
        expect(href, `on ${path}`).not.toMatch(/github\.com\/CogNet-Lab/);
      }
    }
  });
});
