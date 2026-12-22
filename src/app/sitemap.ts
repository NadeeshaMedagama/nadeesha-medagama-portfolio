import type { MetadataRoute } from "next";
import { seoPages } from "@/lib/seo/pages";

export const dynamic = "force-static";

/**
 * Every indexable page, with the date its content last changed and its images.
 * Generated from the SEO registry, so it always matches the pages and their
 * structured data. (Google ignores changefreq and priority, so they are left out.)
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return seoPages().map((page) => ({
    url: page.url,
    lastModified: page.updated,
    images: page.images.map((image) => image.url),
  }));
}
