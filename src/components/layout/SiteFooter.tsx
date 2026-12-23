import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { profile } from "@/content/profile";
import { ExperienceToggle } from "@/components/navigation/ExperienceToggle";
import { chapterNumber, navigation } from "@/lib/site";
import { HomeLink } from "./HomeLink";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";

/** Footer: who this is, every chapter, every profile, the view switch and a way back to the top. */
export function SiteFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-rule bg-surface">
      <div className="container-page grid gap-10 py-12 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <div>
          <HomeLink className="inline-flex items-center gap-3.5 rounded-xl">
            <Logo size={44} />
            <span>
              <span className="block font-bold tracking-[-0.01em]">{profile.name}</span>
              <span className="block text-[0.875rem] text-muted">
                {profile.role}, {profile.university}
              </span>
            </span>
          </HomeLink>
          <p className="mt-5 max-w-[46ch] text-[0.9375rem] text-muted">{profile.intro}</p>
          <SocialLinks personal className="mt-5 -ml-2" />
        </div>

        <nav aria-label="Footer">
          <ul className="grid grid-cols-2 gap-x-6 gap-y-1">
            {navigation.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  prefetch={false}
                  className="flex min-h-10 items-center gap-3 text-[0.9375rem] font-medium text-muted transition-colors hover:text-fg"
                >
                  <span aria-hidden className="font-mono text-[0.75rem] text-amber">
                    {chapterNumber(item.id)}
                  </span>
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-t border-rule">
        <div className="container-page flex flex-col gap-4 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.875rem] text-muted">
            © {year} {profile.name}
          </p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <ExperienceToggle labelled className="min-h-10 text-[0.875rem]" />
            <a
              href="#top"
              className="inline-flex min-h-10 items-center gap-2 text-[0.9375rem] font-semibold"
            >
              <span className="link-underline">Back to top</span>
              <ArrowUp aria-hidden className="size-4" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
