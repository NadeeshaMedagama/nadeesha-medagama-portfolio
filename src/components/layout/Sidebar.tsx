import { ArrowUpRight, FileText } from "lucide-react";
import { profile } from "@/content/profile";
import { ExperienceToggle } from "@/components/navigation/ExperienceToggle";
import { ScrollProgress } from "@/components/navigation/ScrollProgress";
import { HomeLink } from "./HomeLink";
import { Logo } from "./Logo";
import { NavList } from "./NavList";
import { ThemeToggle } from "./ThemeToggle";

/**
 * The site header on large screens: a slim rail down the left with the logo,
 * a numbered chapter list with the reading progress beside it, the CV, the
 * theme switch and the view switch. It widens over the page on hover or
 * keyboard focus to show the labels. Small screens get MobileHeader.
 */
export function Sidebar() {
  const reveal =
    "opacity-0 transition-opacity duration-200 group-focus-within/rail:opacity-100 group-hover/rail:opacity-100";
  return (
    <header className="group/rail fixed inset-y-0 left-0 z-50 hidden w-20 flex-col overflow-hidden border-r border-rule bg-surface/85 backdrop-blur-xl transition-[width,box-shadow] duration-300 ease-out focus-within:w-64 focus-within:shadow-2xl hover:w-64 hover:shadow-2xl lg:flex">
      {/* On the home page it goes back to the top (see HomeLink). */}
      <HomeLink className="flex h-24 shrink-0 items-center gap-3.5 rounded-xl px-[18px]">
        <Logo size={44} />
        <span className={`min-w-0 whitespace-nowrap ${reveal}`}>
          <span className="block text-[0.9375rem] leading-snug font-bold tracking-[-0.01em]">
            {profile.name}
          </span>
          <span className="mt-0.5 block text-[0.75rem] leading-snug text-muted">
            Software engineering
          </span>
        </span>
      </HomeLink>

      <div className="relative min-h-0 flex-1 overflow-y-auto py-2">
        <ScrollProgress
          orientation="vertical"
          className="absolute top-3 bottom-3 left-[7px] w-[2px] overflow-hidden rounded-full"
        />
        <NavList variant="rail" className="relative px-4" />
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-rule px-[18px] py-5">
        <a
          href={profile.cv.href}
          target="_blank"
          rel="noopener noreferrer"
          className="flex h-11 items-center gap-3 rounded-lg bg-accent px-[13px] font-semibold whitespace-nowrap text-on-accent transition-colors hover:bg-accent-hover"
        >
          <FileText aria-hidden className="size-[18px] shrink-0" />
          <span className={`inline-flex items-center gap-1.5 ${reveal}`}>
            {profile.cv.label}
            <ArrowUpRight aria-hidden className="size-4" />
          </span>
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
        {/* Stacked: the collapsed rail is one button wide. */}
        <div className="flex flex-col items-start gap-2">
          <ThemeToggle className="shrink-0" />
          <ExperienceToggle className="shrink-0" />
        </div>
      </div>
    </header>
  );
}
