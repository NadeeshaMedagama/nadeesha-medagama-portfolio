/**
 * Builds the web-ready profile images from the original photograph, and every
 * icon from the vector logo in src/lib/brand.ts.
 *
 *   npm run images
 *
 * Static export has no image-optimisation server, so every size the site uses
 * is generated here once and served as a plain file. Node imports brand.ts
 * directly, which needs Node 22.18 or later.
 */
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { LOGO_SCALE, logoSvg } from "../src/lib/brand.ts";

const SOURCE = join(process.cwd(), "docs", "nadeeshamedagama.jpeg");
const OUT_DIR = join(process.cwd(), "public", "images", "profile");

await mkdir(OUT_DIR, { recursive: true });

// The hero portrait, 4:5, in the widths referenced by its srcset. In colour.
for (const width of [480, 720, 960]) {
  await sharp(SOURCE)
    .resize({ width, height: Math.round((width * 5) / 4), fit: "cover", position: "top" })
    .webp({ quality: 80 })
    .toFile(join(OUT_DIR, `nadeesha-medagama-${width}.webp`));
}

// JPEGs for the structured data (Person image, image sitemap): a 3:4 portrait
// and a 1:1 head-and-shoulders crop, both well over Google's 50,000-pixel minimum.
await sharp(SOURCE)
  .resize({ width: 600, height: 800, fit: "cover", position: "top" })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(join(OUT_DIR, "nadeesha-medagama-600.jpg"));
await sharp(SOURCE)
  .extract({ left: 110, top: 120, width: 720, height: 720 })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(join(OUT_DIR, "nadeesha-medagama-square.jpg"));

// The photo on the generated social-sharing card (the OG renderer does not read WebP).
await sharp(SOURCE)
  .resize({ width: 760, height: 1000, fit: "cover", position: "top" })
  .jpeg({ quality: 80, mozjpeg: true })
  .toFile(join(OUT_DIR, "nadeesha-medagama-og.jpg"));

console.log(`Profile images written to ${OUT_DIR}`);

// Icons, all drawn from the vector logo. Small sizes use the solid version,
// which stays legible at 16 px; large ones the detailed original.
const APP_DIR = join(process.cwd(), "src", "app");
const ICON_DIR = join(process.cwd(), "public", "icons");
await mkdir(ICON_DIR, { recursive: true });

/** Rasterises an SVG at four times the size, then scales down for clean edges. */
function render(svg, size) {
  return sharp(Buffer.from(svg), { density: (72 * size * 4) / 1024 })
    .resize(size, size, { kernel: "lanczos3" })
    .png({ compressionLevel: 9 })
    .toBuffer();
}

/** An .ico file holding PNG images (supported by every browser since 2007). */
function ico(images) {
  const header = Buffer.alloc(6 + 16 * images.length);
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach(({ size, data }, index) => {
    const entry = 6 + 16 * index;
    header.writeUInt8(size, entry);
    header.writeUInt8(size, entry + 1);
    header.writeUInt16LE(1, entry + 4); // colour planes
    header.writeUInt16LE(32, entry + 6); // bits per pixel
    header.writeUInt32LE(data.length, entry + 8);
    header.writeUInt32LE(offset, entry + 12);
    offset += data.length;
  });
  return Buffer.concat([header, ...images.map((image) => image.data)]);
}

const tabIcon = logoSvg({ version: "solid", shape: "circle" });
const roundIcon = logoSvg({ version: "detail", shape: "circle" });
const appIcon = logoSvg({ version: "detail", shape: "square", scale: LOGO_SCALE.appIcon });
const maskableIcon = logoSvg({ version: "detail", shape: "square", scale: LOGO_SCALE.maskable });

// Browser tabs and bookmarks: an SVG, plus favicon.ico for browsers and crawlers
// that ask for /favicon.ico.
await writeFile(join(APP_DIR, "icon.svg"), tabIcon);
const icoImages = [];
for (const size of [16, 32, 48]) icoImages.push({ size, data: await render(tabIcon, size) });
await writeFile(join(APP_DIR, "favicon.ico"), ico(icoImages));

// Apple touch icon: square and opaque; iOS rounds the corners itself.
await writeFile(join(APP_DIR, "apple-icon.png"), await render(appIcon, 180));

// Web app manifest: round icons, and a full-bleed one Android can crop to any shape.
await writeFile(join(ICON_DIR, "icon-192.png"), await render(roundIcon, 192));
await writeFile(join(ICON_DIR, "icon-512.png"), await render(roundIcon, 512));
await writeFile(join(ICON_DIR, "icon-maskable-512.png"), await render(maskableIcon, 512));

console.log("Icons written to src/app (icon.svg, favicon.ico, apple-icon.png) and public/icons");
