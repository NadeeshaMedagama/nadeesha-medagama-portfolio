import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Project } from "@/types/content";

/** A link to the next case study, so a reader can keep going. */
export function NextCaseStudy({ project }: { project: Project }) {
  return (
    <aside aria-label="Next case study" className="container-page pb-16 lg:pb-24">
      <Link
        href={`/projects/${project.slug}/`}
        className="group flex items-center justify-between gap-6 card p-6 transition-colors hover:border-accent sm:p-8"
      >
        <span>
          <span className="block meta font-medium text-muted">Next case study</span>
          <span className="mt-1 block text-[clamp(1.375rem,1.15rem+0.9vw,1.875rem)] leading-tight font-bold tracking-[-0.02em] group-hover:text-accent">
            {project.title}
          </span>
          {project.subtitle && (
            <span className="mt-1 block text-[0.9375rem] text-muted">{project.subtitle}</span>
          )}
        </span>
        <span
          aria-hidden
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent transition-transform duration-200 group-hover:translate-x-1"
        >
          <ArrowRight className="size-5" />
        </span>
      </Link>
    </aside>
  );
}
