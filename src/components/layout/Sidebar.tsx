import Link from "next/link";
import { FileText } from "lucide-react";
import { profile } from "@/content/profile";
import { ButtonLink } from "@/components/ui/ButtonLink";
import { Logo } from "./Logo";
import { NavList } from "./NavList";
import { SocialLinks } from "./SocialLinks";
import { ThemeToggle } from "./ThemeToggle";

/**
 * The site header on large screens: a fixed panel down the left with who this
 * is, the sections, the CV and the theme switch. Small screens get MobileHeader.
 */
export function Sidebar() {
  return (
    <header className="sticky top-0 hidden h-dvh flex-col self-start border-r border-rule bg-surface lg:flex">
      <div className="px-6 pt-8 pb-7">
        <Link href="/" prefetch={false} className="flex items-center gap-3.5 rounded-xl">
          <Logo size={52} />
          <span className="min-w-0">
            <span className="block text-[1.0625rem] leading-snug font-bold tracking-[-0.01em]">
              {profile.name}
            </span>
            <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted">
              {profile.role}
            </span>
          </span>
        </Link>
      </div>

      <NavList className="min-h-0 flex-1 overflow-y-auto px-4" />

      <div className="border-t border-rule px-6 py-6">
        <ButtonLink
          href={profile.cv.href}
          external
          variant="primary"
          className="w-full"
          icon={<FileText aria-hidden className="size-4" />}
        >
          {profile.cv.label}
        </ButtonLink>
        <div className="mt-4 flex items-center justify-between gap-2">
          <SocialLinks className="-ml-2" />
          <ThemeToggle className="size-10" />
        </div>
      </div>
    </header>
  );
}
