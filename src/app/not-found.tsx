import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/ButtonLink";

// Next.js marks this page noindex on its own.
export const metadata: Metadata = {
  title: "Page not found",
};

export default function NotFound() {
  return (
    <section aria-labelledby="not-found-heading" className="container-page section-pad">
      <div className="max-w-3xl card p-8 sm:p-12">
        <p className="meta font-semibold text-accent">Error 404</p>
        <h1
          id="not-found-heading"
          className="mt-3 text-[clamp(2.25rem,1.4rem+3.2vw,3.5rem)] leading-tight font-extrabold tracking-[-0.035em]"
        >
          Page not found
        </h1>
        <p className="mt-5 max-w-[52ch] text-lead text-muted">
          This address does not match any page on the site. It may have moved when the portfolio was
          rebuilt.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/" variant="primary">
            Go to the home page
          </ButtonLink>
          <ButtonLink href="/#projects">See projects</ButtonLink>
        </div>
      </div>
    </section>
  );
}
