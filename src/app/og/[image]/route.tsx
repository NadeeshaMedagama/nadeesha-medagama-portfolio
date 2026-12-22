import { caseStudies, getProject } from "@/content/projects";
import { renderCaseStudyCard, renderProfileCard } from "@/lib/og";

/**
 * Social-sharing images, written to out/og/*.png at build time.
 *
 * A route handler is used instead of the opengraph-image file convention
 * because static export writes that convention's output without a file
 * extension, and static hosts then serve it with the wrong content type.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [
    { image: "home.png" },
    ...caseStudies.map((project) => ({ image: `${project.slug}.png` })),
  ];
}

export async function GET(_request: Request, { params }: { params: Promise<{ image: string }> }) {
  const { image } = await params;
  if (image === "home.png") return renderProfileCard();

  const project = getProject(image.replace(/\.png$/, ""));
  if (!project) return new Response("Not found", { status: 404 });
  return renderCaseStudyCard(project);
}
