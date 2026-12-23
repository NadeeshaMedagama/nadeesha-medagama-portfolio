import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { profile } from "@/content/profile";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { glanceIcons } from "@/components/ui/icons";
import { BEAT } from "@/lib/immersive/layout";
import { ChapterHeader } from "./ChapterHeader";
import { PortraitFrame } from "./PortraitFrame";

/**
 * Chapter 01. Biography with the portrait, the facts at a glance, and the
 * working principles from Nadeesha's own articles. In the immersive view the
 * camera holds on the 3D workspace while this chapter is read.
 */
export function About() {
  const [lead, ...rest] = profile.bio;
  return (
    <section id="about" aria-labelledby="about-heading" data-beat={BEAT.about} className="chapter">
      <div className="container-page">
        <ChapterHeader id="about" kicker="About" title="A glimpse into who I am" />

        {/*
          Editorial layout: the story on the left, a large portrait on the right
          that stays in view while it is read. On small screens the portrait
          comes first, under the chapter title.
        */}
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] lg:gap-12">
          <PortraitFrame className="mx-auto w-full max-w-[24rem] lg:sticky lg:top-24 lg:order-last lg:max-w-none" />

          <div className="flex min-w-0 flex-col gap-6">
            <div data-reveal className="panel overflow-hidden">
              <div className="flex flex-col gap-4 p-6 sm:p-8">
                <p className="text-lead font-medium">{lead}</p>
                {rest.map((paragraph) => (
                  <p key={paragraph.slice(0, 32)} className="text-muted">
                    {paragraph}
                  </p>
                ))}
              </div>
              <dl className="grid gap-px border-t border-rule bg-rule sm:grid-cols-2">
                {profile.glance.map((item) => {
                  const Icon = glanceIcons[item.icon];
                  return (
                    // The icon sits inside the <dt>, so the list keeps valid dt/dd pairs.
                    <div key={item.term} className="relative bg-surface py-4 pr-5 pl-[4.25rem]">
                      <dt className="meta font-medium text-muted">
                        <span
                          aria-hidden
                          className="absolute top-4 left-5 inline-flex size-9 items-center justify-center rounded-xl bg-accent-soft text-accent"
                        >
                          <Icon className="size-[18px]" strokeWidth={1.75} />
                        </span>
                        {item.term}
                      </dt>
                      <dd className="mt-0.5 leading-snug font-semibold">
                        {item.href ? (
                          <Link href={item.href} className="link-underline">
                            {item.detail}
                          </Link>
                        ) : (
                          item.detail
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </div>

            <aside data-reveal aria-labelledby="principles-heading" className="panel p-6 sm:p-8">
              <h3 id="principles-heading" className="heading-card">
                How I work
              </h3>
              <ul className="mt-5 flex flex-col gap-5">
                {profile.principles.map((principle) => (
                  <li key={principle.text} className="grid grid-cols-[1.25rem_1fr] gap-3">
                    <CircleCheck
                      aria-hidden
                      className="mt-0.5 size-5 text-accent"
                      strokeWidth={1.9}
                    />
                    <div>
                      <p className="font-semibold">{principle.text}</p>
                      <p className="mt-1 text-[0.9375rem] text-muted">{principle.detail}</p>
                      <p className="mt-1.5 meta text-muted">
                        From{" "}
                        <ExternalLink
                          href={principle.source.href}
                          className="text-fg link-underline"
                        >
                          {principle.source.title}
                        </ExternalLink>
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </aside>
          </div>
        </div>
      </div>
    </section>
  );
}
