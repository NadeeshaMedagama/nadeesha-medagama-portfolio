import type { Project } from "@/types/content";
import { StackList } from "@/components/ui/StackList";
import { ProjectLinks } from "./ProjectLinks";
import { ProjectMeta } from "./ProjectMeta";
import { ProjectVisual } from "./ProjectVisual";

/** A large card for the most significant projects: the visual beside the story. */
export function FeaturedProject({ project }: { project: Project }) {
  return (
    <article
      aria-labelledby={`project-${project.slug}`}
      className="grid overflow-hidden card lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]"
    >
      {project.visual && (
        // Text first on small screens, so the project is named before its visual.
        <div className="order-2 flex items-center border-t border-rule bg-sunken p-5 sm:p-7 lg:order-1 lg:border-t-0 lg:border-r">
          <ProjectVisual
            visual={project.visual}
            sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
            className="w-full"
          />
        </div>
      )}
      <div className="order-1 flex flex-col p-6 sm:p-8 lg:order-2">
        <ProjectMeta project={project} />
        <h3
          id={`project-${project.slug}`}
          className="mt-4 text-[clamp(1.5rem,1.3rem+0.8vw,1.875rem)] leading-tight font-bold tracking-[-0.02em]"
        >
          {project.title}
        </h3>
        <p className="mt-3 text-muted">{project.summary}</p>
        <p className="mt-4 text-[0.9375rem]">
          <span className="font-semibold">My role: </span>
          <span className="text-muted">{project.role}</span>
        </p>
        <StackList items={project.stack.slice(0, 8)} className="mt-5" />
        <ProjectLinks project={project} className="mt-auto pt-7" />
      </div>
    </article>
  );
}
