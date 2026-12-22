import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { auditSite } from "../scripts/seo/lib/audit.mjs";
import { CASE_STUDIES } from "./helpers";

/**
 * The same audit `npm run seo:check` runs after every build: head tags,
 * structured data (schema.org vocabulary, graph, Google rules, agreement with
 * the page), the sitemap, robots.txt, llms.txt and the manifest.
 */
test.describe("search and structured data", () => {
  // The audit reads files, not the browser; one project is enough.
  test.skip(({ isMobile }) => isMobile, "file-based audit");

  test("the built site has no SEO or schema problems", async () => {
    const report = await auditSite({ outDir: join(process.cwd(), "out") });
    const problems = [
      ...report.site.issues.map((issue) => `site: [${issue.rule}] ${issue.message}`),
      ...report.pages.flatMap((page) =>
        page.issues.map((issue) => `${page.path}: [${issue.rule}] ${issue.at}: ${issue.message}`),
      ),
    ];
    expect(problems).toEqual([]);

    // Every case study is indexable and eligible for the rich results it marks up.
    expect(report.totals.pages).toBe(1 + CASE_STUDIES.length);
    const home = report.pages.find((page) => page.path === "/");
    expect(home?.features).toEqual(expect.arrayContaining(["Profile page", "Site name"]));
    for (const slug of CASE_STUDIES) {
      const page = report.pages.find((candidate) => candidate.path === `/projects/${slug}/`);
      expect(page?.features, slug).toEqual(expect.arrayContaining(["Article", "Breadcrumb"]));
    }
    // The person is described identically wherever they appear.
    expect(report.entities.every((entity) => entity.consistent)).toBe(true);
  });

  test("case studies show the breadcrumb their structured data describes", async ({ page }) => {
    await page.goto(`/projects/${CASE_STUDIES[0]}/`);
    const trail = page.getByRole("navigation", { name: "Breadcrumb" });
    await expect(trail.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    await expect(trail.getByRole("link", { name: "Projects" })).toHaveAttribute(
      "href",
      "/#projects",
    );
    await expect(trail.locator('[aria-current="page"]')).toHaveText(
      await page.locator("h1").innerText(),
    );
  });

  test("serves llms.txt as plain text listing every page", async ({ request }) => {
    const response = await request.get("/llms.txt");
    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("text/plain");
    const text = await response.text();
    for (const slug of CASE_STUDIES) expect(text).toContain(`/projects/${slug}/`);
  });
});
