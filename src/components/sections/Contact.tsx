import { FileText, Mail, MapPin } from "lucide-react";
import type { ReactNode } from "react";
import { profile } from "@/content/profile";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { EmailAddress } from "@/components/ui/EmailAddress";
import { ExternalLink } from "@/components/ui/ExternalLink";
import { GitHubIcon, LinkedInIcon, MediumIcon } from "@/components/ui/BrandIcons";
import { BEAT } from "@/lib/immersive/layout";
import { ContactForm } from "@/components/contact/ContactForm";
import { ChapterHeader } from "./ChapterHeader";

function Row({ icon, term, children }: { icon: ReactNode; term: string; children: ReactNode }) {
  return (
    // The icon sits inside the <dt>, so the list keeps valid dt/dd pairs.
    <div className="relative min-h-10 pl-14 text-left">
      <dt className="meta font-medium text-muted">
        <span
          aria-hidden
          className="absolute top-1/2 left-0 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-xl border border-rule bg-surface text-accent"
        >
          {icon}
        </span>
        {term}
      </dt>
      <dd className="min-w-0 font-semibold">{children}</dd>
    </div>
  );
}

/**
 * Chapter 08, the finale: how to get in touch. In the immersive view the
 * camera arrives at the lit portal where every light path ends, and an amber
 * sweep crosses the screen as the invitation appears. The contact form sits
 * beside the direct details (email, GitHub, Medium); on phones it comes first.
 * The form posts to the site's one function, /api/contact (api/contact.ts).
 */
export function Contact() {
  return (
    <section
      id="contact"
      aria-labelledby="contact-heading"
      data-beat={BEAT.contact}
      className="chapter immersive:pb-[18vh]"
    >
      <div className="container-page">
        <span
          aria-hidden
          data-sweep
          className="pointer-events-none mx-auto mb-12 hidden h-px w-full max-w-3xl origin-center bg-gradient-to-r from-transparent via-glow to-transparent immersive:block"
        />
        <ChapterHeader
          id="contact"
          kicker="Contact"
          title="Let's build something meaningful"
          align="center"
        >
          <p className="mx-auto">
            For software engineering, cloud or DevOps work, a collaboration, or a question about any
            project on this site, send me a message, an email, or connect on LinkedIn.
          </p>
        </ChapterHeader>

        <div data-reveal className="mt-9 flex flex-wrap justify-center gap-3">
          <ButtonLink
            href={`mailto:${profile.email}`}
            variant="primary"
            icon={<Mail aria-hidden className="size-4" />}
          >
            Email me
          </ButtonLink>
          <ButtonLink href={profile.social.linkedin} external icon={<LinkedInIcon size={16} />}>
            Connect on LinkedIn
          </ButtonLink>
          <ButtonLink
            href={profile.cv.href}
            external
            icon={<FileText aria-hidden className="size-4" />}
          >
            {profile.cv.label}
          </ButtonLink>
        </div>

        <div className="mx-auto mt-12 grid max-w-6xl items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-8">
          <div data-reveal className="panel p-6 sm:p-9">
            <h3 id="contact-form-heading" className="heading-card">
              Send me a message
            </h3>
            <p className="mt-1.5 meta text-muted">
              Fields marked <span className="text-amber">*</span> are required.
            </p>
            <div className="mt-8">
              <ContactForm email={profile.email} />
            </div>
          </div>

          <dl data-reveal className="panel grid gap-5 p-6 sm:grid-cols-2 sm:p-8 lg:grid-cols-1">
            <Row icon={<Mail className="size-[18px]" strokeWidth={1.75} />} term="Email">
              <a href={`mailto:${profile.email}`} className="link-underline">
                <EmailAddress address={profile.email} />
              </a>
            </Row>
            <Row icon={<GitHubIcon size={18} />} term="GitHub">
              <ExternalLink href={profile.social.github} className="link-underline">
                NadeeshaMedagama
              </ExternalLink>
            </Row>
            <Row icon={<MediumIcon size={18} />} term="Writing">
              <ExternalLink href={profile.social.medium} className="link-underline">
                Medium articles
              </ExternalLink>
            </Row>
            <Row icon={<MapPin className="size-[18px]" strokeWidth={1.75} />} term="Based in">
              {profile.location}
            </Row>
          </dl>
        </div>
      </div>
    </section>
  );
}
