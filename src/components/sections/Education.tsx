import { Award, CalendarDays, GraduationCap, Users } from "lucide-react";
import { certifications, community, education } from "@/content/education";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { BEAT } from "@/lib/immersive/layout";
import { ChapterHeader } from "./ChapterHeader";

/**
 * Chapter 06. Education, certifications and community roles. Kept calm: in the
 * immersive view the camera rises to look back over the whole path so far.
 */
export function Education() {
  return (
    <section
      id="education"
      aria-labelledby="education-heading"
      data-beat={BEAT.education}
      className="chapter"
    >
      <div className="container-page">
        <ChapterHeader id="education" kicker="Education" title="Where I keep learning" />

        <div className="mt-10 grid gap-6 lg:grid-cols-12">
          <ol className="flex flex-col gap-5 lg:col-span-5">
            {education.map((entry) => (
              <li key={entry.institution} data-reveal className="panel p-6">
                <div className="flex items-start gap-4">
                  <span
                    aria-hidden
                    className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent"
                  >
                    <GraduationCap className="size-5" strokeWidth={1.75} />
                  </span>
                  <div>
                    <p className="inline-flex items-center gap-1.5 meta font-semibold text-muted">
                      <CalendarDays aria-hidden className="size-3.5" />
                      {entry.period}
                    </p>
                    <h3 className="mt-1.5 heading-card text-lg">{entry.qualification}</h3>
                    <p className="mt-1 font-medium text-muted">{entry.institution}</p>
                    {entry.detail && (
                      <p className="mt-3 inline-block rounded-md bg-sunken px-2.5 py-1 text-[0.875rem] font-semibold">
                        {entry.detail}
                      </p>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div className="flex flex-col gap-6 lg:col-span-7">
            <section
              data-reveal
              aria-labelledby="certifications-heading"
              className="panel p-6 sm:p-7"
            >
              <h3
                id="certifications-heading"
                className="flex items-center gap-2.5 heading-card text-lg"
              >
                <Award aria-hidden className="size-5 text-accent" strokeWidth={1.75} />
                Certifications and competitions
              </h3>
              <ul className="mt-4">
                {certifications.map((item) => (
                  <li
                    key={item.name}
                    className="grid grid-cols-[1fr_auto] items-baseline gap-x-6 gap-y-1 border-t border-rule py-3.5 first:border-t-0 first:pt-1"
                  >
                    <div>
                      <p className="font-semibold">{item.name}</p>
                      <p className="text-[0.9375rem] text-muted">
                        {item.issuer}
                        {item.year && <>, {item.year}</>}
                      </p>
                    </div>
                    {item.href && (
                      <ExternalLink
                        href={item.href}
                        className="text-[0.9375rem] font-semibold text-accent link-underline"
                      >
                        Certificate<span className="sr-only"> for {item.name}</span>
                      </ExternalLink>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section data-reveal aria-labelledby="community-heading" className="panel p-6 sm:p-7">
              <h3 id="community-heading" className="flex items-center gap-2.5 heading-card text-lg">
                <Users aria-hidden className="size-5 text-accent" strokeWidth={1.75} />
                Community
              </h3>
              <ul className="mt-4 grid gap-4 sm:grid-cols-3">
                {community.map((item) => (
                  <li key={item.organisation}>
                    <p className="font-semibold">{item.role}</p>
                    <p className="text-[0.9375rem] text-muted">{item.organisation}</p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      </div>
    </section>
  );
}
