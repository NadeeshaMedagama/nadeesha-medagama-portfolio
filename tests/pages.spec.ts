import { expect, test } from "@playwright/test";
import { CASE_STUDIES, trackErrors } from "./helpers";

test.describe("case studies", () => {
  for (const slug of CASE_STUDIES) {
    test(`/projects/${slug}/ renders with its own metadata`, async ({ page, request }) => {
      const errors = trackErrors(page);
      const response = await page.goto(`/projects/${slug}/`);
      expect(response?.status()).toBe(200);

      await expect(page.locator("h1")).toHaveCount(1);
      await expect(page).toHaveTitle(/case study \| Nadeesha Medagama$/);
      await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
        "href",
        new RegExp(`/projects/${slug}/$`),
      );
      await expect(page.getByRole("navigation", { name: "On this page" })).toBeVisible();
      await expect(page.locator("section#overview")).toHaveCount(1);

      const ogImage = await page.locator('meta[property="og:image"]').getAttribute("content");
      const image = await request.get(new URL(ogImage!).pathname);
      expect(image.status()).toBe(200);
      expect(image.headers()["content-type"]).toBe("image/png");

      // Every entry in the page index points at a section on the page.
      const anchors = await page
        .getByRole("navigation", { name: "On this page" })
        .getByRole("link")
        .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
      for (const anchor of anchors) {
        await expect(page.locator(anchor!), `${anchor} on ${slug}`).toHaveCount(1);
      }

      const data = JSON.parse(
        (await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}",
      );
      const types = (data["@graph"] as { "@type": string }[]).map((node) => node["@type"]);
      expect(types).toContain("BreadcrumbList");
      expect(errors).toEqual([]);
    });
  }

  test("a project without a case study has no page", async ({ request }) => {
    const response = await request.get("/projects/novalearn/");
    expect(response.status()).toBe(404);
  });

  test("the PineGen work has no case study page; it lives in Experience only", async ({
    request,
  }) => {
    const response = await request.get("/projects/pinegen-structured-data/");
    expect(response.status()).toBe(404);
  });
});

test.describe("not found", () => {
  test("an unknown address gets the 404 page, marked noindex", async ({ page }) => {
    const response = await page.goto("/this-page-does-not-exist/");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toContainText("Page not found");
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    await expect(page.getByRole("link", { name: "Go to the home page" })).toBeVisible();
  });
});
