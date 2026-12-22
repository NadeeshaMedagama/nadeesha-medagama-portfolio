import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { caseStudies, getProject } from "@/content/projects";
import { CaseStudyBody } from "@/components/case-study/CaseStudyBody";
import { CaseStudyHeader } from "@/components/case-study/CaseStudyHeader";
import { NextCaseStudy } from "@/components/case-study/NextCaseStudy";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMetadata } from "@/lib/seo/metadata";
import { caseStudySeoPage } from "@/lib/seo/pages";
import { caseStudyGraph } from "@/lib/seo/schema";

type Params = { params: Promise<{ slug: string }> };

/** Only projects with a written case study get a page. Every other slug is a 404. */
export const dynamicParams = false;

export function generateStaticParams() {
  return caseStudies.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project?.caseStudy) return {};
  return pageMetadata(caseStudySeoPage(project));
}

export default async function CaseStudyPage({ params }: Params) {
  const { slug } = await params;
  const project = getProject(slug);
  if (!project?.caseStudy) notFound();

  const index = caseStudies.findIndex((candidate) => candidate.slug === project.slug);
  const next = caseStudies[(index + 1) % caseStudies.length];

  return (
    <>
      <JsonLd graph={caseStudyGraph(caseStudySeoPage(project))} />
      <CaseStudyHeader project={project} />
      <CaseStudyBody project={project} />
      {next && next.slug !== project.slug && <NextCaseStudy project={next} />}
    </>
  );
}
