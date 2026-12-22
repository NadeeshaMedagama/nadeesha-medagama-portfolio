import { articles } from "@/content/articles";
import { profile } from "@/content/profile";
import { seoPages } from "@/lib/seo/pages";
import { absoluteUrl } from "@/lib/site";

/**
 * /llms.txt: a plain summary of the site for AI assistants and AI search
 * (https://llmstxt.org). Generated from the same registry and content as the
 * pages, so it never says anything the site does not.
 */
export const dynamic = "force-static";

export function GET() {
  const [home, ...caseStudies] = seoPages();
  const lines = [
    `# ${profile.name}`,
    "",
    `> ${profile.role} at the ${profile.university}, based in ${profile.location}. ${profile.intro}`,
    "",
    "## Portfolio",
    "",
    `- [Home](${home!.url}): ${home!.description}`,
    `- [CV](${profile.cv.href}): the current CV, on Google Drive.`,
    "",
    "## Case studies",
    "",
    ...caseStudies.map((page) =>
      page.kind === "case-study"
        ? `- [${page.project.title}](${page.url}): ${page.description}`
        : "",
    ),
    "",
    "## Writing",
    "",
    ...articles.map((article) => `- [${article.title}](${article.href}): ${article.summary}`),
    "",
    "## Profiles",
    "",
    `- [GitHub](${profile.social.github})`,
    `- [LinkedIn](${profile.social.linkedin})`,
    `- [Medium](${profile.social.medium})`,
    `- Email: ${profile.email}`,
    "",
    `Sitemap: ${absoluteUrl("/sitemap.xml")}`,
    "",
  ];
  return new Response(lines.join("\n"), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
