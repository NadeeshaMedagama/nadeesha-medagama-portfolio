/* eslint-disable @next/next/no-img-element -- static export: pre-sized WebP with srcset. */
import { ArrowRight, FileText } from "lucide-react";
import type { CSSProperties } from "react";
import { profile } from "@/content/profile";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { GitHubIcon, LinkedInIcon } from "@/components/ui/BrandIcons";
import { BEAT } from "@/lib/immersive/layout";

/**
 * The opening.
 *
 * Immersive view: a tall section with a screen-high sticky stage. While it is
 * pinned, scrolling flies the camera from the front of the 3D logo round to
 * the start of the light path (beats hero-start to hero-end); the name and
 * introduction drift away and a closing line takes their place.
 *
 * Standard view: an ordinary hero with the logo badge beside the text.
 */
export function Hero() {
  const [first, ...rest] = profile.name.split(" ");
  return (
    <section id="home" aria-labelledby="hero-heading" className="relative immersive:h-[240vh]">
      {/* Camera beats: the start of the page, and the end of the pinned stretch. */}
      <span
        aria-hidden
        data-beat={BEAT.heroStart}
        data-beat-mode="point"
        className="absolute top-0"
      />
      <span
        aria-hidden
        data-beat={BEAT.heroEnd}
        data-beat-mode="point"
        className="absolute top-[calc(100%-100vh)]"
      />

      {/* Upright phones and tablets: the text sits low, so the 3D logo can stand above it. */}
      {/* Landscape: the text starts at a fixed height (not centred), so late web fonts cannot move it. */}
      <div className="immersive:sticky immersive:top-0 immersive:flex immersive:h-svh immersive:items-start immersive:portrait:items-end">
        {/* Immersive view: a still of the opening scene until the live one is ready. */}
        <div aria-hidden className="hero-poster" />
        <div className="container-page pt-12 pb-16 sm:pt-16 lg:pt-24 immersive:pt-[clamp(5.5rem,calc(50svh-16rem),14rem)] immersive:pb-0 immersive:portrait:pt-0 immersive:portrait:pb-24">
          <div className="grid items-center gap-x-14 gap-y-12 lg:grid-cols-[minmax(0,1fr)_19rem] immersive:lg:grid-cols-1">
            <div
              data-hero-copy
              className="max-w-[46rem] immersive:lg:max-w-[33rem] immersive:xl:max-w-[46rem]"
            >
              <p
                data-hero-item
                style={{ "--i": 0 } as CSSProperties}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 kicker text-amber"
              >
                <span>{profile.role}</span>
                <span aria-hidden className="h-px w-8 bg-glow" />
                <span>{profile.university}</span>
              </p>
              <h1
                id="hero-heading"
                className="mt-5 text-[clamp(2.75rem,1.2rem+5.6vw,5.75rem)] leading-[0.98] font-extrabold tracking-[-0.045em] immersive:text-[clamp(3rem,1rem+7vw,7.25rem)]"
              >
                <span data-hero-item style={{ "--i": 1 } as CSSProperties} className="block">
                  {first}
                </span>
                <span data-hero-item style={{ "--i": 2 } as CSSProperties} className="block">
                  {rest.join(" ")}
                </span>
              </h1>
              <p
                data-hero-item
                style={{ "--i": 3 } as CSSProperties}
                className="mt-6 text-[clamp(1.25rem,1.05rem+0.8vw,1.75rem)] leading-tight font-bold tracking-[-0.02em]"
              >
                Build. <span className="text-accent">Automate.</span> Engineer.
              </p>
              <p
                data-hero-item
                style={{ "--i": 4 } as CSSProperties}
                className="mt-4 max-w-[54ch] text-lead text-muted immersive:text-fg/80"
              >
                {profile.intro}
              </p>

              <div
                data-hero-item
                style={{ "--i": 5 } as CSSProperties}
                className="mt-9 flex flex-wrap items-center gap-3"
              >
                <ButtonLink
                  href="/#projects"
                  variant="primary"
                  icon={<ArrowRight aria-hidden className="size-4" />}
                >
                  Explore my work
                </ButtonLink>
                <ButtonLink
                  href={profile.cv.href}
                  external
                  icon={<FileText aria-hidden className="size-4" />}
                >
                  {profile.cv.label}
                </ButtonLink>
                <a
                  href={profile.social.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  className="inline-flex size-11 items-center justify-center rounded-lg border border-rule-strong bg-surface text-fg transition-colors hover:border-accent hover:text-accent"
                >
                  <GitHubIcon size={18} />
                  <span className="sr-only">GitHub (opens in a new tab)</span>
                </a>
                <a
                  href={profile.social.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-magnetic
                  className="inline-flex size-11 items-center justify-center rounded-lg border border-rule-strong bg-surface text-fg transition-colors hover:border-accent hover:text-accent"
                >
                  <LinkedInIcon size={18} />
                  <span className="sr-only">LinkedIn (opens in a new tab)</span>
                </a>
              </div>
            </div>

            {/* Standard view only: a still of the 3D opening (day or night, with the theme). */}
            <div
              aria-hidden
              className="relative mx-auto hidden size-[19rem] overflow-hidden rounded-[2rem] border border-rule bg-sunken lg:block immersive:lg:hidden"
            >
              <img
                src="/images/scene/hero-day-480.webp"
                srcSet="/images/scene/hero-day-480.webp 480w, /images/scene/hero-day-960.webp 960w"
                sizes="19rem"
                alt=""
                width={480}
                height={480}
                decoding="async"
                className="theme-when-light size-full object-cover"
              />
              <img
                src="/images/scene/hero-night-480.webp"
                srcSet="/images/scene/hero-night-480.webp 480w, /images/scene/hero-night-960.webp 960w"
                sizes="19rem"
                alt=""
                width={480}
                height={480}
                loading="lazy"
                decoding="async"
                className="theme-when-dark size-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Immersive view only: the closing line of the opening, and the scroll cue. */}
        <p
          data-hero-statement
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-[16vh] hidden px-6 text-center text-[clamp(1.5rem,1rem+2.4vw,3rem)] leading-tight font-extrabold tracking-[-0.035em] opacity-0 immersive:block"
        >
          Curiosity <span className="text-amber">→</span> engineering{" "}
          <span className="text-amber">→</span> impact
        </p>
        <a
          href="#about"
          data-hero-cue
          className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 rounded-lg px-3 py-2 kicker text-muted transition-colors hover:text-fg immersive:flex"
        >
          <span>Scroll to explore</span>
          <span
            aria-hidden
            className="scroll-cue relative h-10 w-px overflow-hidden bg-rule-strong"
          />
          <span className="sr-only">: skip to About</span>
        </a>
      </div>
    </section>
  );
}
