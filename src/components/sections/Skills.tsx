import Link from "next/link";
import { skills } from "@/content/skills";
import { projects } from "@/content/projects";
import { BEAT } from "@/lib/immersive/layout";
import { cn } from "@/lib/cn";
import { ChapterHeader } from "./ChapterHeader";
import { SkillFocusArea } from "./SkillFocusArea";

/** Find where a project named in the evidence list can be read about on this site. */
function evidenceHref(title: string): string | undefined {
  const project = projects.find((candidate) => candidate.title === title);
  if (!project) return undefined;
  return project.caseStudy ? `/projects/${project.slug}/` : "/#projects";
}

const levelStyles = {
  "hands-on": "border-accent/30 bg-accent-soft font-semibold text-accent",
  working: "border-rule bg-surface text-muted",
};

/**
 * Chapter 04. Technologies grouped by area. Each is marked hands-on or working
 * knowledge. No percentages. In the immersive view the 3D network has one node
 * per group; pointing at a group here lights its node.
 */
export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      data-beat={BEAT.skills}
      className="chapter"
    >
      <div className="container-page">
        <ChapterHeader id="skills" kicker="Skills" title="Software, cloud, automation and AI">
          <p>Grouped by what they are for. I only list tools I have used, and I mark how.</p>
        </ChapterHeader>

        <dl data-reveal className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[0.9375rem]">
          <div className="flex items-center gap-2.5">
            <dt>
              <span
                className={cn(
                  "inline-block rounded-md border px-2 py-0.5",
                  levelStyles["hands-on"],
                )}
              >
                Hands-on
              </span>
            </dt>
            <dd className="text-muted">used regularly in my projects and roles</dd>
          </div>
          <div className="flex items-center gap-2.5">
            <dt>
              <span
                className={cn("inline-block rounded-md border px-2 py-0.5", levelStyles.working)}
              >
                Working knowledge
              </span>
            </dt>
            <dd className="text-muted">used in smaller projects, coursework or labs</dd>
          </div>
        </dl>

        <SkillFocusArea className="mt-10 grid gap-5 md:grid-cols-2 immersive:lg:max-w-[52rem]">
          {skills.map((group, index) => (
            <section
              key={group.name}
              data-reveal
              data-skill-index={index}
              aria-labelledby={`skills-group-${index}`}
              className="panel flex flex-col p-6 transition-colors hover:border-glow/70"
            >
              <h3 id={`skills-group-${index}`} className="font-bold">
                {group.name}
              </h3>
              <ul className="mt-4 flex flex-wrap gap-2">
                {group.items.map((item) => (
                  <li
                    key={item.name}
                    className={cn(
                      "rounded-md border px-2.5 py-1 text-[0.875rem] leading-snug",
                      levelStyles[item.level],
                    )}
                  >
                    {item.name}
                    <span className="sr-only">
                      , {item.level === "hands-on" ? "hands-on" : "working knowledge"}
                    </span>
                  </li>
                ))}
              </ul>
              {group.evidence && (
                <p className="mt-auto pt-5 meta text-muted">
                  Used in{" "}
                  {group.evidence.map((title, index) => {
                    const href = evidenceHref(title);
                    const separator =
                      index === 0 ? "" : index === group.evidence!.length - 1 ? " and " : ", ";
                    return (
                      <span key={title}>
                        {separator}
                        {href ? (
                          <Link
                            href={href}
                            prefetch={href.startsWith("/#") ? false : undefined}
                            className="font-semibold text-fg link-underline"
                          >
                            {title}
                          </Link>
                        ) : (
                          title
                        )}
                      </span>
                    );
                  })}
                </p>
              )}
            </section>
          ))}
        </SkillFocusArea>
      </div>
    </section>
  );
}
