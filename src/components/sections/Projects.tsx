import { archive, projects } from "@/content/projects";
import { profile } from "@/content/profile";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { FeaturedProject } from "@/components/projects/FeaturedProject";
import { ProjectArchive } from "@/components/projects/ProjectArchive";
import { ProjectCard } from "@/components/projects/ProjectCard";

/** Featured work, then a grid of other projects, then the archive. Research has its own section. */
export function Projects() {
  const featured = projects.filter((project) => project.featured);
  const more = projects.filter((project) => !project.featured && project.category !== "Research");

  return (
    <section
      id="projects"
      aria-labelledby="projects-heading"
      className="border-t border-rule section-pad"
    >
      <div className="container-page">
        <SectionHeader id="projects" title="Selected work">
          <p>
            Work from my internship and my own practice in cloud-native engineering. Every project
            links to its code or a write-up, and the larger ones have full case studies.
          </p>
        </SectionHeader>

        <div className="mt-12 flex flex-col gap-8">
          {featured.map((project) => (
            <FeaturedProject key={project.slug} project={project} />
          ))}
        </div>

        <h3 className="mt-20 heading-card text-2xl">More projects</h3>
        {/* Two columns that fill top to bottom, so cards without a visual leave no gaps. */}
        <div className="mt-6 gap-6 *:mb-6 *:break-inside-avoid md:columns-2">
          {more.map((project) => (
            <ProjectCard key={project.slug} project={project} />
          ))}
        </div>

        <h3 className="mt-14 heading-card text-2xl">Archive</h3>
        <p className="mt-2 text-muted">Earlier and smaller projects, newest first.</p>
        <div className="mt-6 overflow-hidden card">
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
    </section>
  );
}
