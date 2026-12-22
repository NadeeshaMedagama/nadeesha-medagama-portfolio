import type { NextConfig } from "next";

/**
 * The portfolio is a fully static site: every page is rendered at build time
 * into `out/`, which AWS Amplify serves from its CDN. There is no server, so
 * there is nothing to patch, scale or pay for beyond hosting.
 */
const nextConfig: NextConfig = {
  output: "export",
  // `/projects/devchoreo/` is written as `projects/devchoreo/index.html`,
  // which every static host (Amplify included) serves without rewrite rules.
  trailingSlash: true,
  // Static export has no image-optimisation server. Images are pre-sized
  // and converted to WebP by `npm run images` instead.
  images: { unoptimized: true },
  reactStrictMode: true,
};

export default nextConfig;
