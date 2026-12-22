import Link from "next/link";
import { skills } from "@/content/skills";
import { projects } from "@/content/projects";
import { SectionHeader } from "@/components/ui/SectionHeader";
import { cn } from "@/lib/cn";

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

/** Technologies grouped by area. Each is marked hands-on or working knowledge. No percentages. */
export function Skills() {
  return (
    <section
      id="skills"
      aria-labelledby="skills-heading"
      className="border-t border-rule section-pad"
    >
      <div className="container-page">
        <SectionHeader id="skills" title="Skills and tools">
          <p>Grouped by what they are for. I only list tools I have used, and I mark how.</p>
        </SectionHeader>

        <dl className="mt-8 flex flex-wrap gap-x-8 gap-y-3 text-[0.9375rem]">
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

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {skills.map((group) => (
            <section
              key={group.name}
              aria-labelledby={`skills-${group.name}`}
              className="flex flex-col card p-6"
            >
              <h3 id={`skills-${group.name}`} className="font-bold">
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
        </div>
      </div>
    </section>
  );
}
