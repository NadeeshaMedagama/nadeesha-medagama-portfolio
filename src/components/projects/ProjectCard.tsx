import type { Project } from "@/types/content";
import { StackList } from "@/components/ui/StackList";
import { ProjectLinks } from "./ProjectLinks";
import { ProjectMeta } from "./ProjectMeta";
import { ProjectVisual } from "./ProjectVisual";

/** A project in the grid below the featured work. */
export function ProjectCard({ project }: { project: Project }) {
  return (
    <article
      aria-labelledby={`project-${project.slug}`}
      className="panel flex flex-col overflow-hidden"
    >
      {project.visual && (
        <div className="border-b border-rule bg-sunken p-4 sm:p-5">
          <ProjectVisual
            visual={project.visual}
            sizes="(min-width: 1280px) 500px, (min-width: 768px) 45vw, 100vw"
          />
        </div>
      )}
      <div className="flex flex-1 flex-col p-6">
        <ProjectMeta project={project} />
        <h3 id={`project-${project.slug}`} className="mt-3.5 heading-card">
          {project.title}
        </h3>
        <p className="mt-2.5 text-[0.9375rem] text-muted">{project.summary}</p>
        <StackList items={project.stack.slice(0, 6)} className="mt-4" />
        <ProjectLinks project={project} className="mt-auto pt-6" />
      </div>
    </article>
  );
}
