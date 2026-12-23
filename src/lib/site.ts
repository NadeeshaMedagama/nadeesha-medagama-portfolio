/** Site-wide constants. Content lives in src/content; this file is wiring only. */
import { profile } from "@/content/profile";
import { homeSeo } from "@/content/seo";

/**
 * The production address: the custom domain on Vercel. The bare domain,
 * nadeesham.dev, redirects here, so every canonical URL uses the www form.
 */
const DEFAULT_SITE_URL = "https://www.nadeesham.dev";

/**
 * Public origin, without a trailing slash. Canonical URLs, the sitemap, the
 * structured data and sharing cards all use it, on every deployment, so a
 * preview never competes with production. To move to another domain, change
 * DEFAULT_SITE_URL (or set NEXT_PUBLIC_SITE_URL in the Vercel project) and redeploy.
 */
export const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "");

/** The site name search engines show next to results. */
export const siteName = profile.name;

export const siteTitle = `${profile.name} | Software Engineering Portfolio`;

/** The home page's search description, also the site-wide default. */
export const siteDescription = homeSeo.description;

/** Language of every page: <html lang>, og:locale and schema.org inLanguage. */
export const siteLanguage = "en-GB";
export const siteOgLocale = "en_GB";

export function absoluteUrl(path = "/"): string {
  return new URL(path, `${siteUrl}/`).toString();
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
}

/** Site navigation, in page order. Each id matches a section id on the home page. */
export const navigation: NavItem[] = [
  { id: "about", label: "About", href: "/#about" },
  { id: "experience", label: "Experience", href: "/#experience" },
  { id: "projects", label: "Projects", href: "/#projects" },
  { id: "skills", label: "Skills", href: "/#skills" },
  { id: "research", label: "Research", href: "/#research" },
  { id: "education", label: "Education", href: "/#education" },
  { id: "writing", label: "Writing", href: "/#writing" },
  { id: "contact", label: "Contact", href: "/#contact" },
];

/** Chapter numbers, as on each section's kicker and in the navigation: 01 About … 08 Contact. */
export function chapterNumber(id: string): string {
  return String(navigation.findIndex((item) => item.id === id) + 1).padStart(2, "0");
}
