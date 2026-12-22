/**
 * Captures screenshots of the live project deployments and writes them as
 * optimised WebP files to public/images/projects/.
 *
 *   node scripts/capture-project-screenshots.mjs              # all projects
 *   node scripts/capture-project-screenshots.mjs novalearn    # one project
 *   PW_CHANNEL=chrome node scripts/capture-project-screenshots.mjs   # use installed Chrome
 *
 * Every screenshot is of a deployment Nadeesha built and hosts. Re-run it after
 * a redesign of any of these apps so the portfolio stays truthful, and look at
 * every image before publishing: a broken deployment captures as an error page.
 */
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { join } from "node:path";

const OUT_DIR = join(process.cwd(), "public", "images", "projects");
const WIDTHS = [1280, 640];

/**
 * slug → live URL, for projects whose visual is a screenshot. Keep in sync
 * with `src/content/projects.ts`.
 *
 * Not listed: cinema (its Vercel deployment returned 404 on 22 Dec 2026; add
 * `cinema: "https://cinema-management-system-tan.vercel.app/"` back once it is
 * redeployed) and devchoreo (its card shows a native diagram instead).
 */
const TARGETS = {
  "sri-ko-lms": "https://app-t7u8.vercel.app/",
  novalearn: "https://nova-learn-lms-nadeeshamedagama.netlify.app/",
  modgoviya: "https://mod-goviya-farmer-assistance-mern-p.vercel.app/",
};

const only = process.argv.slice(2);
const entries = Object.entries(TARGETS).filter(([slug]) => !only.length || only.includes(slug));

await mkdir(OUT_DIR, { recursive: true });
// Set PW_CHANNEL=chrome to use the installed Google Chrome instead of the Playwright build.
const browser = await chromium.launch(
  process.env.PW_CHANNEL ? { channel: process.env.PW_CHANNEL } : {},
);
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  colorScheme: "light",
  reducedMotion: "reduce",
});

for (const [slug, url] of entries) {
  const page = await context.newPage();
  try {
    await page.goto(url, { waitUntil: "networkidle", timeout: 60_000 });
    // Let web fonts, lazy images and entrance animations settle.
    await page.waitForTimeout(2500);
    const png = await page.screenshot({ type: "png" });
    for (const width of WIDTHS) {
      const file = join(OUT_DIR, `${slug}-${width}.webp`);
      await sharp(png).resize({ width }).webp({ quality: 78 }).toFile(file);
    }
    console.log(`✓ ${slug}  ${url}`);
  } catch (error) {
    console.error(`✗ ${slug}  ${url}\n  ${error instanceof Error ? error.message : error}`);
    process.exitCode = 1;
  } finally {
    await page.close();
  }
}

await browser.close();
