import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { Project } from "@/types/content";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { StackList } from "@/components/ui/StackList";
import { ProjectMeta } from "@/components/projects/ProjectMeta";
import { Screenshot } from "@/components/projects/Screenshot";

/** The opening of a case study: what it is, the key facts, and where to see it. */
export function CaseStudyHeader({ project }: { project: Project }) {
  const facts = [
    { term: "Role", detail: project.role },
    { term: "Team", detail: project.team },
    { term: "Period", detail: project.period },
    { term: "Status", detail: project.status },
  ];

  return (
    <header className="container-page pt-8 pb-12 sm:pt-12 lg:pt-16">
      {/* The same trail as the page's BreadcrumbList structured data. */}
      <nav aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[0.9375rem] font-semibold text-muted">
          <li className="inline-flex items-center gap-1.5">
            <Link href="/" prefetch={false} className="link-underline hover:text-accent">
              Home
            </Link>
            <ChevronRight aria-hidden className="size-4 text-rule-strong" />
          </li>
          <li className="inline-flex items-center gap-1.5">
            <Link href="/#projects" prefetch={false} className="link-underline hover:text-accent">
              Projects
            </Link>
            <ChevronRight aria-hidden className="size-4 text-rule-strong" />
          </li>
          <li>
            <span aria-current="page" className="text-fg">
              {project.title}
            </span>
          </li>
        </ol>
      </nav>

      <div className="mt-8">
        <ProjectMeta project={project} />
      </div>
      <h1 className="mt-4 text-[clamp(2.25rem,1.4rem+3.2vw,3.75rem)] leading-[1.08] font-extrabold tracking-[-0.035em]">
        {project.title}
      </h1>
      {project.subtitle && (
        <p className="mt-4 max-w-[44ch] text-[clamp(1.1875rem,1.05rem+0.5vw,1.4375rem)] leading-snug font-semibold text-accent">
          {project.subtitle}
        </p>
      )}
      <p className="mt-5 max-w-[64ch] text-lead text-muted">{project.summary}</p>

      <dl className="mt-10 grid gap-px overflow-hidden rounded-2xl border border-rule bg-rule sm:grid-cols-2 xl:grid-cols-4">
        {facts.map((fact) => (
          <div key={fact.term} className="bg-surface p-5">
            <dt className="meta font-medium text-muted">{fact.term}</dt>
            <dd className="mt-1 leading-snug font-semibold">{fact.detail}</dd>
          </div>
        ))}
      </dl>

      {project.stack.length > 0 && <StackList items={project.stack} className="mt-6" />}

      {project.links.length > 0 && (
        <div className="mt-8 flex flex-wrap gap-3">
          {project.links.map((link, index) => (
            <ButtonLink
              key={link.href}
              href={link.href}
              external
              variant={index === 0 ? "primary" : "secondary"}
            >
              {link.label}
            </ButtonLink>
          ))}
        </div>
      )}

      {project.visual?.type === "screenshot" && (
        <div className="mt-12">
          <Screenshot {...project.visual} sizes="(min-width: 1280px) 1020px, 100vw" priority />
        </div>
      )}
    </header>
  );
}
