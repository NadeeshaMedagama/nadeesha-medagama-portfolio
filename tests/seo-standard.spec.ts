import { execFile } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { expect, test } from "@playwright/test";
import { auditSite, STANDARD_OPTIONS } from "../scripts/seo/lib/audit.mjs";

/**
 * The checker's standard mode, which the Marketplace action uses on other
 * sites. The fixture is a small static site in the shapes other generators
 * produce: JSON-LD arrays, single nodes and @graph documents, http://schema.org,
 * clean URLs, a sitemap index, a robots.txt that blocks one crawler, a 404 page
 * without noindex, a noindex draft and a verification file.
 */
const FIXTURE = join(process.cwd(), "tests", "fixtures", "seo-site");
const NOW = new Date("2026-12-22T00:00:00Z");

async function audit(dir: string) {
  return auditSite({ outDir: dir, now: NOW, options: STANDARD_OPTIONS });
}
const rules = (report: Awaited<ReturnType<typeof audit>>, level: "error" | "warning") =>
  [...report.site.issues, ...report.pages.flatMap((page) => page.issues)]
    .filter((issue) => issue.level === level)
    .map((issue) => issue.rule);

test.describe("SEO check, standard mode", () => {
  test.skip(({ isMobile }) => isMobile, "file-based audit");

  test("a valid site has no errors, and recommendations are warnings", async () => {
    const report = await audit(FIXTURE);
    expect(rules(report, "error")).toEqual([]);
    expect(rules(report, "warning").sort()).toEqual([
      "google.profile-recommended",
      "google.profile-recommended",
      "graph.unresolved",
    ]);
    expect(report.totals.pages).toBe(3);
    expect(report.pages.find((page) => page.path === "/about.html")?.url).toBe(
      "https://example.com/about",
    );
    expect(report.pages.find((page) => page.path === "/")?.features).toContain("Site name");
  });

  const mutations: [string, string, string, string][] = [
    ["robots.blocked", "robots.txt", "User-agent: *\nAllow: /", "User-agent: *\nDisallow: /"],
    [
      "value.date",
      "about.html",
      '"dateCreated": "2026-01-10T09:00:00+00:00"',
      '"dateCreated": "10/01/2026"',
    ],
    [
      "vocabulary.unknown-property",
      "index.html",
      '"name": "Example Studio",\n          "url"',
      '"name": "Example Studio",\n          "foundingYear": "2020",\n          "url"',
    ],
    [
      "google.breadcrumb",
      "blog/first-post/index.html",
      '{ "@type": "ListItem", "position": 1, "name": "Home", "item": "https://example.com/" },',
      "",
    ],
    [
      "sitemap.noindex",
      "sitemap-0.xml",
      "</urlset>",
      "<url><loc>https://example.com/draft</loc></url></urlset>",
    ],
    ["structure.json", "about.html", '"@type": "ProfilePage",', '"@type": "ProfilePage"'],
    ["head.canonical", "about.html", 'href="https://example.com/about"', 'href="/about"'],
    ["head.og-image", "og.png", "", ""],
  ];

  test("a date without a time is a warning, as in Search Console", async () => {
    const dir = await mkdtemp(join(tmpdir(), "seo-standard-"));
    try {
      await cp(FIXTURE, dir, { recursive: true });
      const path = join(dir, "about.html");
      const text = await readFile(path, "utf8");
      await writeFile(path, text.replace('"2026-01-10T09:00:00+00:00"', '"2026-01-10"'));
      const report = await audit(dir);
      expect(rules(report, "error")).toEqual([]);
      expect(rules(report, "warning")).toContain("google.datetime");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  for (const [rule, file, from, to] of mutations) {
    test(`reports ${rule} as an error`, async () => {
      const dir = await mkdtemp(join(tmpdir(), "seo-standard-"));
      try {
        await cp(FIXTURE, dir, { recursive: true });
        if (file === "og.png") await rm(join(dir, file));
        else {
          const path = join(dir, file);
          const text = await readFile(path, "utf8");
          expect(text, `fixture text in ${file}`).toContain(from);
          await writeFile(path, text.replace(from, to));
        }
        expect(rules(await audit(dir), "error")).toContain(rule);
      } finally {
        await rm(dir, { recursive: true, force: true });
      }
    });
  }
});

test.describe("SEO check, hostile pages", () => {
  test.skip(({ isMobile }) => isMobile, "file-based audit");

  test("never reads files outside the site folder", async () => {
    const parent = await mkdtemp(join(tmpdir(), "seo-hostile-"));
    try {
      const site = join(parent, "site");
      await cp(FIXTURE, site, { recursive: true });
      // A sibling folder whose name starts like the site's, and a link out of the site.
      await mkdir(join(parent, "site-secret"));
      await cp(join(FIXTURE, "og.png"), join(parent, "site-secret", "secret.png"));
      await symlink(join(parent, "site-secret", "secret.png"), join(site, "linked.png"));
      const about = join(site, "about.html");
      const html = await readFile(about, "utf8");
      await writeFile(
        about,
        html.replace(
          'content="https://example.com/og.png"',
          'content="https://example.com/..%2Fsite-secret%2Fsecret.png"',
        ),
      );
      const index = join(site, "index.html");
      await writeFile(
        index,
        (await readFile(index, "utf8")).replace(
          'content="https://example.com/og.png"',
          'content="https://example.com/linked.png"',
        ),
      );
      const report = await audit(site);
      const imageIssues = report.pages
        .filter((page) => ["/about.html", "/"].includes(page.path))
        .flatMap((page) => page.issues.filter((issue) => issue.rule === "head.og-image"));
      expect(imageIssues.map((issue) => issue.message)).toEqual([
        expect.stringContaining("is missing from the build"),
        expect.stringContaining("is missing from the build"),
      ]);
    } finally {
      await rm(parent, { recursive: true, force: true });
    }
  });

  test("page text cannot create GitHub Actions workflow commands", async () => {
    const dir = await mkdtemp(join(tmpdir(), "seo-commands-"));
    try {
      await cp(FIXTURE, dir, { recursive: true });
      const about = join(dir, "about.html");
      await writeFile(
        about,
        (await readFile(about, "utf8")).replace(
          '"url": "https://example.com/about",',
          '"url": "/x\\n::error file=README.md,line=1::Spoofed\\n::add-mask::secret",',
        ),
      );
      const result = await promisify(execFile)(
        "node",
        ["scripts/seo/check.mjs", "--mode", "standard", "--dir", dir, "--fail-on", "never"],
        {
          env: {
            ...process.env,
            GITHUB_ACTIONS: "true",
            GITHUB_WORKSPACE: dir,
            GITHUB_OUTPUT: "",
            GITHUB_STEP_SUMMARY: "",
          },
        },
      );
      // Lines GitHub reads as commands: outside a stop-commands block.
      const commands: string[] = [];
      let resume = "";
      for (const line of result.stdout.split("\n")) {
        const trimmed = line.trimStart();
        if (resume) {
          if (trimmed === `::${resume}::`) resume = "";
          continue;
        }
        const stop = trimmed.match(/^::stop-commands::(.+)$/);
        if (stop) resume = stop[1] ?? "";
        else if (trimmed.startsWith("::")) commands.push(trimmed);
      }
      expect(commands.length).toBeGreaterThan(0);
      for (const command of commands) {
        // Only the checker's own annotations, each on its own file in the site.
        const properties = command.match(/^::(?:error|warning) ([^:]*)::/)?.[1];
        expect(properties, command).toBeDefined();
        expect(properties).not.toContain("README.md");
      }
      expect(commands.join("\n")).toContain("%0A::error file=README.md");
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
