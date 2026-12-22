"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { navigation } from "@/lib/site";
import { sectionIcons } from "@/components/ui/icons";
import { cn } from "@/lib/cn";

/** Watches the home-page sections and returns the id of the one in view. */
function useActiveSection(enabled: boolean): string | null {
  const [active, setActive] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled) return;
    // The hero is watched too, so scrolling back to the top clears the highlight.
    const sections = ["home", ...navigation.map((item) => item.id)]
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible[0]) setActive(visible[0].target.id);
      },
      // A thin band across the middle of the viewport decides the active section.
      { rootMargin: "-45% 0px -50% 0px" },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, [enabled]);

  return enabled ? active : null;
}

/**
 * The section list, with an icon for each. On the home page it marks the
 * section in view; on a case study it marks Projects, where case studies live.
 */
export function NavList({
  className,
  onNavigate,
  large = false,
}: {
  className?: string;
  onNavigate?: () => void;
  large?: boolean;
}) {
  const pathname = usePathname();
  const inView = useActiveSection(pathname === "/");
  const active = pathname.startsWith("/projects/") ? "projects" : inView;

  return (
    <nav aria-label="Main" className={className}>
      <ul className="flex flex-col gap-1">
        {navigation.map((item) => {
          const Icon = sectionIcons[item.id];
          const isActive = active === item.id;
          return (
            <li key={item.id}>
              <Link
                href={item.href}
                prefetch={false}
                onClick={onNavigate}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 font-medium transition-colors",
                  large ? "min-h-13 text-lg" : "min-h-11 text-[0.9375rem]",
                  isActive
                    ? "bg-accent-soft font-semibold text-accent"
                    : "text-muted hover:bg-sunken hover:text-fg",
                )}
              >
                {Icon && (
                  <Icon
                    aria-hidden
                    className={large ? "size-5" : "size-[18px]"}
                    strokeWidth={isActive ? 2.1 : 1.75}
                  />
                )}
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
