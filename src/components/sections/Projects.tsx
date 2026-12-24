import { archive, projects } from "@/content/projects";
import { profile } from "@/content/profile";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { FeaturedProject } from "@/components/projects/FeaturedProject";
import { ProjectArchive } from "@/components/projects/ProjectArchive";
import { ProjectCard } from "@/components/projects/ProjectCard";
import { BEAT } from "@/lib/immersive/layout";
import { ChapterHeader } from "./ChapterHeader";

/**
 * Chapter 03. Featured work, then a grid of other projects, then the archive.
 * Research has its own chapter. In the immersive view the camera visits each
 * featured project's display in the 3D exhibition, then pulls back to the
 * gallery wall for the rest.
 */
export function Projects() {
  const featured = projects.filter((project) => project.featured);
  const more = projects.filter((project) => !project.featured && project.category !== "Research");
  const half = Math.ceil(more.length / 2);
  const columns = [more.slice(0, half), more.slice(half)];

  return (
    <section id="projects" aria-labelledby="projects-heading" className="chapter">
      <div className="container-page">
        <ChapterHeader id="projects" kicker="Projects" title="Things I have built">
          <p>
            Ideas, then architecture, then implementation. Work from my internship and my own
            practice in cloud-native engineering. Every project links to its code or a write-up, and
            the larger ones have full case studies.
          </p>
        </ChapterHeader>

        <div className="mt-12 flex flex-col gap-8 immersive:gap-0">
          {featured.map((project, index) => (
            <FeaturedProject key={project.slug} project={project} index={index} />
          ))}
        </div>

        <div data-beat={BEAT.projectsMore} className="beat-gap pt-20 immersive:pt-0">
          <h3 data-reveal className="heading-card text-2xl">
            More projects
          </h3>
          {/*
           * Two columns that fill top to bottom, so cards without a visual leave no gaps.
           * Real elements, not CSS columns: Safari draws the frosted, animated cards of
           * the second CSS column below the first one, behind the archive.
           */}
          <div className="mt-6 grid grid-cols-1 items-start gap-6 md:grid-cols-2">
            {columns.map((column, index) => (
              <div key={index} className="flex min-w-0 flex-col gap-6">
                {column.map((project) => (
                  <div key={project.slug} data-reveal>
                    <ProjectCard project={project} />
                  </div>
                ))}
              </div>
            ))}
          </div>

          <h3 data-reveal className="mt-14 heading-card text-2xl">
            Archive
          </h3>
          <p data-reveal className="mt-2 text-muted">
            Earlier and smaller projects, newest first.
          </p>
          <div data-reveal className="panel mt-6 overflow-hidden">
            <ProjectArchive entries={archive} />
          </div>
          <p className="mt-6 font-semibold">
            <ExternalLink
              href={`${profile.social.github}?tab=repositories`}
              className="text-accent link-underline"
            >
              See all repositories on GitHub
            </ExternalLink>
          </p>
        </div>
      </div>
    </section>
  );
}
