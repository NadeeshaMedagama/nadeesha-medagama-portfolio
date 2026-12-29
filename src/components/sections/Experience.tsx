import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { experience } from "@/content/experience";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { StackList } from "@/components/ui/StackList";
import { BEAT } from "@/lib/immersive/layout";
import { cn } from "@/lib/cn";
import { ChapterHeader } from "./ChapterHeader";

/**
 * Chapter 02. Roles, in content order. In the immersive view each role is its own
 * beat: the camera follows the light path to that role's node, which lights up
 * while the card is read.
 */
export function Experience() {
  return (
    <section id="experience" aria-labelledby="experience-heading" className="chapter">
      <div className="container-page">
        <ChapterHeader id="experience" kicker="Experience" title="Learn. Build. Contribute.">
          <p>Internships where I worked on real products with engineering teams.</p>
        </ChapterHeader>

        <ol className="relative mt-12 flex flex-col gap-6 immersive:max-w-[46rem] immersive:gap-0">
          {experience.map((entry, index) => {
            const [from, to] = entry.period.split(" – ");
            return (
              <li
                key={entry.id}
                data-beat={BEAT.experience(index)}
                className={cn("relative sm:pl-14", index > 0 && "beat-gap")}
              >
                {/* The node on the timeline, numbered like the stops on the path. */}
                <span
                  aria-hidden
                  className="absolute top-7 left-0 hidden size-9 items-center justify-center rounded-full border border-glow/60 bg-surface font-mono text-[0.75rem] text-amber sm:inline-flex"
                >
                  {String(index + 1).padStart(2, "0")}
                </span>

                <article
                  data-reveal
                  aria-labelledby={`role-${entry.id}`}
                  className="panel p-6 sm:p-8"
                >
                  <div className="flex flex-col-reverse gap-3 md:flex-row md:items-start md:justify-between md:gap-6">
                    <div>
                      <h3 id={`role-${entry.id}`} className="heading-card text-[1.375rem]">
                        {entry.role}
                      </h3>
                      <p className="mt-1 font-semibold text-accent">
                        {entry.organisation}
                        {entry.unit && (
                          <span className="font-medium text-muted">, {entry.unit}</span>
                        )}
                      </p>
                    </div>
                    <p className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-rule bg-sunken px-3 py-1 meta font-semibold whitespace-nowrap text-muted">
                      <CalendarDays aria-hidden className="size-3.5" />
                      <span>
                        <time dateTime={entry.start}>{from}</time>
                        {to && (
                          <>
                            {" – "}
                            <time dateTime={entry.end}>{to}</time>
                          </>
                        )}
                        {entry.duration && <span className="font-medium"> ({entry.duration})</span>}
                      </span>
                    </p>
                  </div>

                  <p className="mt-5 max-w-[68ch]">{entry.summary}</p>
                  <ul className="mt-4 flex max-w-[68ch] flex-col gap-2.5">
                    {entry.highlights.map((highlight) => (
                      <li
                        key={highlight.slice(0, 40)}
                        className="grid grid-cols-[1rem_1fr] gap-2.5 text-[0.9375rem] text-muted"
                      >
                        <span aria-hidden className="mt-[0.6em] size-1.5 rounded-full bg-glow" />
                        {highlight}
                      </li>
                    ))}
                  </ul>
                  <StackList items={entry.stack} className="mt-6" />
                  {entry.links.length > 0 && (
                    <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 border-t border-rule pt-5 text-[0.9375rem] font-semibold">
                      {entry.links.map((link) => (
                        <li key={link.label}>
                          {link.kind === "case-study" ? (
                            <Link
                              href={`/projects/${link.slug}/`}
                              className="group inline-flex items-center gap-1.5 text-accent"
                            >
                              <span className="link-underline">{link.label}</span>
                              <ArrowRight
                                aria-hidden
                                className="size-4 transition-transform duration-150 group-hover:translate-x-0.5"
                              />
                            </Link>
                          ) : (
                            <ExternalLink href={link.href} className="text-accent link-underline">
                              {link.label}
                            </ExternalLink>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
