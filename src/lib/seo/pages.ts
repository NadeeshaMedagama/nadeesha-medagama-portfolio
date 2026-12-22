import { profile } from "@/content/profile";
import { caseStudies } from "@/content/projects";
import { caseStudySeo, homeSeo } from "@/content/seo";
import type { PageSeo, Project } from "@/types/content";
import { absoluteUrl, siteTitle } from "@/lib/site";
import { ogSize } from "@/lib/og";

/**
 * The SEO registry: every page search engines may index, and everything about
 * it that the metadata, the structured data, the sitemap and llms.txt need.
 * Those four are generated from this list, so they cannot disagree.
 *
 * To add a page: add it here, give it an entry in src/content/seo.ts, and run
 * `npm run build`. The build fails if anything about it is incomplete.
 */

export interface SeoImage {
  /** Path on this site, e.g. /og/home.png. */
  path: string;
  url: string;
  alt: string;
}

interface BasePage extends PageSeo {
  /** Path with a trailing slash, e.g. /projects/devchoreo/. */
  path: string;
  /** Absolute canonical URL. */
  url: string;
  /** The full <title>, exactly as rendered. */
  title: string;
  /** The title used for sharing (og:title, twitter:title). */
  shareTitle: string;
  /** The sharing card. */
  card: SeoImage & { width: number; height: number };
  /** Images shown on the page, listed in the image sitemap. The check confirms each is on the page. */
  images: SeoImage[];
}

export interface ProfileSeoPage extends BasePage {
  kind: "profile";
}

export interface CaseStudySeoPage extends BasePage {
  kind: "case-study";
  project: Project;
  /** The title passed to Next.js, which adds " | Nadeesha Medagama". */
  metaTitle: string;
}

export type SeoPage = ProfileSeoPage | CaseStudySeoPage;

const image = (path: string, alt: string): SeoImage => ({ path, url: absoluteUrl(path), alt });

/**
 * The portrait for structured data, in two of the shapes Google prefers:
 * square, and 3:4. JPEG, the most widely read format. Built by `npm run images`.
 */
export const portraits = {
  square: image("/images/profile/nadeesha-medagama-square.jpg", `Portrait of ${profile.name}`),
  tall: image("/images/profile/nadeesha-medagama-600.jpg", `Portrait of ${profile.name}`),
};

/** The portrait the home page shows (the hero image's src). */
const heroPortrait = image(
  "/images/profile/nadeesha-medagama-720.webp",
  `Portrait of ${profile.name}`,
);

function seoFor(path: string, entry: PageSeo | undefined): PageSeo {
  if (!entry) {
    throw new Error(`No SEO entry for ${path}. Add one to src/content/seo.ts.`);
  }
  return entry;
}

function homePage(): ProfileSeoPage {
  return {
    kind: "profile",
    path: "/",
    url: absoluteUrl("/"),
    title: siteTitle,
    shareTitle: siteTitle,
    card: { ...image("/og/home.png", `${profile.name}, ${profile.role}`), ...ogSize },
    images: [heroPortrait],
    ...seoFor("/", homeSeo),
  };
}

function caseStudyPage(project: Project): CaseStudySeoPage {
  const path = `/projects/${project.slug}/`;
  const metaTitle = `${project.title} case study`;
  const screenshot =
    project.visual?.type === "screenshot"
      ? [image(`${project.visual.src}-1280.webp`, project.visual.alt)]
      : [];
  return {
    kind: "case-study",
    project,
    path,
    url: absoluteUrl(path),
    metaTitle,
    title: `${metaTitle} | ${profile.name}`,
    shareTitle: metaTitle,
    card: {
      ...image(`/og/${project.slug}.png`, `${project.title}: case study by ${profile.name}`),
      ...ogSize,
    },
    images: screenshot,
    ...seoFor(path, caseStudySeo[project.slug]),
  };
}

/** Every indexable page, home first. */
export function seoPages(): SeoPage[] {
  return [homePage(), ...caseStudies.map(caseStudyPage)];
}

export function homeSeoPage(): ProfileSeoPage {
  return homePage();
}

export function caseStudySeoPage(project: Project): CaseStudySeoPage {
  return caseStudyPage(project);
}
