import Link from "next/link";
import { profile } from "@/content/profile";
import { ScrollProgress } from "@/components/navigation/ScrollProgress";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { ThemeToggle } from "./ThemeToggle";

/** The site header below 1024px: name, theme switch, the menu, and the reading progress. */
export function MobileHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-rule bg-surface lg:hidden immersive:bg-surface/85 immersive:backdrop-blur-xl">
      <div className="flex h-16 items-center justify-between gap-3 px-[clamp(1.25rem,0.5rem+3vw,3rem)]">
        <Link href="/" prefetch={false} className="flex min-w-0 items-center gap-3 rounded-lg">
          <Logo size={36} />
          <span className="truncate font-bold tracking-[-0.01em]">{profile.name}</span>
        </Link>
        <div className="flex shrink-0 items-center gap-2">
          <ThemeToggle />
          <MobileMenu />
        </div>
      </div>
      <ScrollProgress orientation="horizontal" className="absolute inset-x-0 -bottom-px h-0.5" />
    </header>
  );
}
