import type { NextConfig } from "next";

/**
 * The portfolio is a static site: every page is rendered at build time into
 * `out/`, which Vercel serves from its CDN. The one piece of server code is
 * the contact form's function, api/contact.ts, which Vercel deploys beside
 * the export (vercel.json). Next.js does not build it, so `next dev` has no
 * /api/contact: the form then offers the message as an email instead.
 */
const nextConfig: NextConfig = {
  output: "export",
  // `/projects/devchoreo/` is written as `projects/devchoreo/index.html`,
  // which every static host serves without rewrite rules. On Vercel, bare
  // paths redirect to the slash form through vercel.json, not trailingSlash,
  // so /api/contact is left alone.
  trailingSlash: true,
  // Static export has no image-optimisation server. Images are pre-sized
  // and converted to WebP by `npm run images` instead.
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
