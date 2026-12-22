import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { Project } from "@/types/content";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { cn } from "@/lib/cn";

/** The case-study link (when there is one) followed by the project's external links. */
export function ProjectLinks({
  project,
  className,
  max,
}: {
  project: Project;
  className?: string;
  max?: number;
}) {
  const external = typeof max === "number" ? project.links.slice(0, max) : project.links;
  return (
    <ul
      className={cn(
        "flex flex-wrap items-center gap-x-6 gap-y-2 text-[0.9375rem] font-semibold",
        className,
      )}
    >
      {project.caseStudy && (
        <li>
          <Link
            href={`/projects/${project.slug}/`}
            className="group inline-flex items-center gap-1.5 text-accent"
          >
            <span className="link-underline">
              Read the case study<span className="sr-only">: {project.title}</span>
            </span>
            <ArrowRight
              aria-hidden
              className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
            />
          </Link>
        </li>
      )}
      {external.map((link) => (
        <li key={link.href}>
          <ExternalLink href={link.href} className="text-fg link-underline">
            {link.label}
            <span className="sr-only">: {project.title}</span>
          </ExternalLink>
        </li>
      ))}
    </ul>
  );
}
