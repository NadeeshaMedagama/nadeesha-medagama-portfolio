import type { Project } from "@/types/content";

/** Category, where the work happened, and when. */
export function ProjectMeta({ project }: { project: Project }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-2 meta text-muted">
      <span className="rounded-full bg-accent-soft px-2.5 py-0.5 font-semibold text-accent">
        {project.category}
      </span>
      <span>
        {project.context}, {project.period}
      </span>
    </p>
  );
}
