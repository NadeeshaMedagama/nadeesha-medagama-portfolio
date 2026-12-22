import type { Metadata } from "next";
import { profile } from "@/content/profile";
import { siteName, siteOgLocale, siteUrl } from "@/lib/site";
import type { SeoPage } from "./pages";

/**
 * The <head> tags for an indexable page: title, description, canonical URL,
 * robots directives, Open Graph and Twitter cards. Built from the same
 * registry entry as the page's structured data.
 *
 * Page-level openGraph replaces the layout's rather than merging with it, so
 * every shared field is repeated here.
 */

const robots: Metadata["robots"] = {
  index: true,
  follow: true,
  // Let search engines show a large image preview and a full-length snippet.
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
};

export function pageMetadata(page: SeoPage): Metadata {
  const images = [
    {
      url: page.card.path,
      width: page.card.width,
      height: page.card.height,
      alt: page.card.alt,
      type: "image/png",
    },
  ];
  const shared = {
    description: page.description,
    alternates: { canonical: page.path },
    robots,
    twitter: {
      card: "summary_large_image" as const,
      title: page.shareTitle,
      description: page.description,
      images,
    },
  };
  const openGraph = {
    url: page.path,
    title: page.shareTitle,
    description: page.description,
    siteName: `${siteName} portfolio`,
    locale: siteOgLocale,
    images,
  };

  if (page.kind === "profile") {
    const [firstName, ...rest] = profile.name.split(" ");
    return {
      ...shared,
      title: { absolute: page.title },
      openGraph: { ...openGraph, type: "profile", firstName, lastName: rest.join(" ") },
    };
  }

  return {
    ...shared,
    title: page.metaTitle,
    openGraph: {
      ...openGraph,
      type: "article",
      publishedTime: page.published,
      modifiedTime: page.updated,
      authors: [`${siteUrl}/`],
      section: "Case studies",
      tags: page.project.stack,
    },
  };
}
