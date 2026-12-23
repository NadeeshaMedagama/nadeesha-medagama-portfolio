// Captures still posters of the opening 3D scene (the logo), in the day and
// night palettes, for the standard view's hero. Run against the preview
// server after a build:
//
//   npm run build && node scripts/serve.mjs &   (port 4173)
//   node scripts/capture-posters.mjs
//
// The page's own text is hidden for the capture, so the posters show only
// the scene. Writes public/images/scene/hero-{day,night}-{480,960}.webp.
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const base = process.env.POSTER_URL ?? "http://localhost:4173/";
const outDir = fileURLToPath(new URL("../public/images/scene/", import.meta.url));
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [name, theme] of [
    ["day", "light"],
    ["night", "dark"],
  ]) {
    // A square, high-density viewport: the logo sits in the middle of the frame.
    const page = await browser.newPage({
      viewport: { width: 960, height: 960 },
      deviceScaleFactor: 1,
    });
    await page.addInitScript((value) => {
      localStorage.setItem("theme", value);
      localStorage.setItem("experience", "immersive");
    }, theme);
    await page.goto(base, { waitUntil: "networkidle" });
    await page.waitForSelector(".world[data-ready]", { timeout: 30_000 });
    await page.addStyleTag({
      // The scene alone: no page, and no veil (the page adds its own where needed).
      content:
        "main > :not(.world), header, footer, .pointer-spot { visibility: hidden !important; } .world::after { display: none !important; }",
    });
    await page.waitForTimeout(2500);
    const png = await page.screenshot();
    for (const size of [960, 480]) {
      await sharp(png)
        .resize(size, size)
        .webp({ quality: 82 })
        .toFile(`${outDir}hero-${name}-${size}.webp`);
    }
    console.log(`hero-${name}: done`);
    await page.close();
  }
} finally {
  await browser.close();
}
