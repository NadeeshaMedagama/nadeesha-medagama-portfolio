import type { ReactNode } from "react";
import type { CaseStudy, Project } from "@/types/content";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { ArchitectureDiagram } from "@/components/projects/ArchitectureDiagram";
import { CodeFigure } from "@/components/projects/CodeFigure";
import { MetricFigure } from "@/components/projects/MetricFigure";

interface SectionSpec {
  id: string;
  title: string;
  render: () => ReactNode;
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.slice(0, 48)} className="grid grid-cols-[0.875rem_1fr] gap-3">
          <span aria-hidden className="mt-[0.62em] size-1.5 rounded-full bg-accent" />
          {item}
        </li>
      ))}
    </ul>
  );
}

function Paragraphs({ items }: { items: string[] }) {
  return (
    <div className="flex flex-col gap-5">
      {items.map((item) => (
        <p key={item.slice(0, 48)}>{item}</p>
      ))}
    </div>
  );
}

/** Builds the list of sections a case study has. Missing content means a missing section, never a placeholder. */
function sectionsFor(project: Project, cs: CaseStudy): SectionSpec[] {
  let figure = 0;
  const specs: (SectionSpec | false | undefined)[] = [
    {
      id: "overview",
      title: "Overview",
      render: () => (
        <>
          <Paragraphs items={cs.overview} />
          {project.visual?.type === "code" && (
            <CodeFigure
              filename={project.visual.filename}
              code={project.visual.code}
              className="mt-8"
            />
          )}
        </>
      ),
    },
    !!cs.problem?.length && {
      id: "problem",
      title: "The problem",
      render: () => <Paragraphs items={cs.problem!} />,
    },
    !!cs.objectives?.length && {
      id: "objectives",
      title: "Objectives",
      render: () => <Bullets items={cs.objectives!} />,
    },
    !!cs.contribution && {
      id: "contribution",
      title: "My contribution",
      render: () => (
        <div className="flex flex-col gap-8">
          <div>
            {cs.contribution!.team && <h3 className="mb-4 text-lg font-bold">What I did</h3>}
            <Bullets items={cs.contribution!.individual} />
          </div>
          {cs.contribution!.team && (
            <div>
              <h3 className="mb-4 text-lg font-bold">What the team did</h3>
              <Bullets items={cs.contribution!.team} />
            </div>
          )}
        </div>
      ),
    },
    !!cs.architecture && {
      id: "architecture",
      title: "Architecture",
      render: () => <ArchitectureDiagram architecture={cs.architecture!} figure={++figure} />,
    },
    !!cs.workflow?.length && {
      id: "how-it-works",
      title: "How it works",
      render: () => (
        <ol className="flex flex-col">
          {cs.workflow!.map((step, index) => (
            <li
              key={step.title}
              className="grid grid-cols-[2.5rem_1fr] gap-4 border-t border-rule py-5 first:border-t-0 first:pt-0"
            >
              <span
                className="inline-flex size-9 items-center justify-center rounded-full bg-accent-soft font-bold text-accent tabular-nums"
                aria-hidden
              >
                {index + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold">
                  <span className="sr-only">Step {index + 1}: </span>
                  {step.title}
                </h3>
                <p className="mt-1 text-muted">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      ),
    },
    !!cs.decisions?.length && {
      id: "decisions",
      title: "Key decisions",
      render: () => (
        <dl className="flex flex-col gap-4">
          {cs.decisions!.map((decision) => (
            <div key={decision.title} className="card border-l-4 border-l-accent p-5">
              <dt className="text-lg font-bold">{decision.title}</dt>
              <dd className="mt-2 text-muted">{decision.body}</dd>
            </div>
          ))}
        </dl>
      ),
    },
    !!cs.challenges?.length && {
      id: "challenges",
      title: "Problems and fixes",
      render: () => (
        <ul className="flex flex-col gap-4">
          {cs.challenges!.map((item) => (
            <li
              key={item.problem.slice(0, 48)}
              className="grid gap-4 card p-5 sm:grid-cols-2 sm:gap-8"
            >
              <div>
                <p className="meta font-semibold text-muted">Problem</p>
                <p className="mt-1.5">{item.problem}</p>
              </div>
              <div>
                <p className="meta font-semibold text-accent">Fix</p>
                <p className="mt-1.5">{item.fix}</p>
              </div>
            </li>
          ))}
        </ul>
      ),
    },
    !!cs.testing?.length && {
      id: "testing",
      title: "Testing",
      render: () => <Bullets items={cs.testing!} />,
    },
    !!(cs.results?.length || cs.metrics?.length) && {
      id: "results",
      title: "Results",
      render: () => (
        <div className="flex flex-col gap-8">
          {cs.metrics && (
            <MetricFigure
              items={cs.metrics}
              caption={`Figure ${++figure}. Measured on the audited URLs before and after the rebuild.`}
            />
          )}
          {cs.results && <Bullets items={cs.results} />}
        </div>
      ),
    },
    !!cs.lessons?.length && {
      id: "lessons",
      title: "Lessons",
      render: () => (
        <figure>
          <blockquote>
            <ul className="flex flex-col gap-4">
              {cs.lessons!.map((lesson) => (
                <li
                  key={lesson}
                  className="border-l-4 border-accent pl-5 text-xl leading-snug font-semibold"
                >
                  {lesson}
                </li>
              ))}
            </ul>
          </blockquote>
          {cs.lessonsSource && (
            <figcaption className="mt-6 text-[0.9375rem] text-muted">
              In my own words, from{" "}
              <ExternalLink href={cs.lessonsSource.href} className="text-fg link-underline">
                {cs.lessonsSource.title}
              </ExternalLink>
            </figcaption>
          )}
        </figure>
      ),
    },
    !!cs.next?.length && {
      id: "next-steps",
      title: "Next steps",
      render: () => <Bullets items={cs.next!} />,
    },
    !!cs.related?.length && {
      id: "related",
      title: "Related work",
      render: () => (
        <ul className="flex flex-col gap-3">
          {cs.related!.map((link) => (
            <li key={link.href}>
              <ExternalLink href={link.href} className="font-semibold link-underline">
                {link.label}
              </ExternalLink>
            </li>
          ))}
        </ul>
      ),
    },
  ];
  return specs.filter((spec): spec is SectionSpec => Boolean(spec));
}

/** The case-study body: an index of sections and the sections themselves. */
export function CaseStudyBody({ project }: { project: Project }) {
  const cs = project.caseStudy;
  if (!cs) return null;
  const sections = sectionsFor(project, cs);

  return (
    <div className="border-t border-rule py-12 lg:py-16">
      <div className="container-page grid gap-10 lg:grid-cols-12 lg:gap-10">
        <nav aria-label="On this page" className="lg:col-span-3">
          <div className="card p-5 lg:sticky lg:top-8">
            <h2 className="meta font-semibold text-muted">On this page</h2>
            <ol className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[0.9375rem] lg:flex-col lg:gap-2">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="font-medium hover:text-accent">
                    {section.title}
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </nav>

        <article className="min-w-0 lg:col-span-9">
          {cs.notice && (
            <p className="mb-12 rounded-xl border border-accent/30 bg-accent-soft p-5 text-[0.9375rem]">
              <span className="font-semibold">About this page. </span>
              <span className="text-muted">{cs.notice}</span>
            </p>
          )}
          <div className="flex flex-col gap-16 lg:gap-20">
            {sections.map((section) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="max-w-[70ch] [&:has(figure)]:max-w-none"
              >
                <h2
                  id={`${section.id}-heading`}
                  className="mb-5 text-[clamp(1.5rem,1.3rem+0.8vw,1.875rem)] leading-tight font-bold tracking-[-0.02em]"
                >
                  {section.title}
                </h2>
                {section.render()}
              </section>
            ))}
          </div>
        </article>
      </div>
    </div>
  );
}
