import type { Project } from "@/types/content";
import { StackList } from "@/components/ui/StackList";
import { BEAT } from "@/lib/immersive/layout";
import { cn } from "@/lib/cn";
import { ProjectLinks } from "./ProjectLinks";
import { ProjectMeta } from "./ProjectMeta";
import { ProjectVisual } from "./ProjectVisual";

/**
 * A large card for the most significant projects: the visual beside the story.
 * In the immersive view on large screens the card stands alone, and the same
 * visual is shown on the project's display in the 3D exhibition beside it.
 */
export function FeaturedProject({ project, index }: { project: Project; index: number }) {
  return (
    <article
      data-beat={BEAT.project(index)}
      data-reveal
      aria-labelledby={`project-${project.slug}`}
      className={cn(
        "panel grid overflow-hidden lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]",
        "immersive:max-w-[46rem] immersive:lg:grid-cols-1",
        index > 0 && "beat-gap",
      )}
    >
      {project.visual && (
        // Text first on small screens, so the project is named before its visual.
        <div className="order-2 flex items-center border-t border-rule bg-sunken p-5 sm:p-7 lg:order-1 lg:border-t-0 lg:border-r immersive:lg:hidden">
          <ProjectVisual
            visual={project.visual}
            sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, 100vw"
            className="w-full"
          />
        </div>
      )}
      <div className="order-1 flex flex-col p-6 sm:p-8 lg:order-2">
        <p className="mb-3 kicker text-amber">Exhibit {String(index + 1).padStart(2, "0")}</p>
        <ProjectMeta project={project} />
        <h3
          id={`project-${project.slug}`}
          className="mt-4 text-[clamp(1.625rem,1.3rem+1vw,2.25rem)] leading-tight font-extrabold tracking-[-0.03em]"
        >
          {project.title}
        </h3>
        {project.subtitle && <p className="mt-1.5 font-semibold">{project.subtitle}</p>}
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
