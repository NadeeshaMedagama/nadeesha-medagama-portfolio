"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { chapterNumber, navigation } from "@/lib/site";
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
 * The section list. Two looks:
 * - "rail": the slim desktop rail. Each chapter shows its number; the label
 *   slides out when the rail expands on hover or keyboard focus. The chapter
 *   in view is marked in amber.
 * - "menu": the full-screen mobile menu, with an icon and number per chapter.
 * On the home page it marks the chapter in view; on a case study, Projects.
 */
export function NavList({
  className,
  onNavigate,
  variant,
}: {
  className?: string;
  onNavigate?: () => void;
  variant: "rail" | "menu";
}) {
  const pathname = usePathname();
  const inView = useActiveSection(pathname === "/");
  const active = pathname.startsWith("/projects/") ? "projects" : inView;

  return (
    <nav aria-label="Main" className={className}>
      <ul className={cn("flex flex-col", variant === "rail" ? "gap-0.5" : "gap-1")}>
        {navigation.map((item) => {
          const Icon = sectionIcons[item.id];
          const isActive = active === item.id;
          const number = chapterNumber(item.id);

          if (variant === "rail") {
            return (
              <li key={item.id}>
                <Link
                  href={item.href}
                  prefetch={false}
                  onClick={onNavigate}
                  aria-current={isActive ? "true" : undefined}
                  className={cn(
                    "relative flex h-11 items-center rounded-lg text-[0.9375rem] font-medium whitespace-nowrap transition-colors",
                    isActive ? "text-fg" : "text-muted hover:text-fg",
                  )}
                >
                  {/* The marker: a dot, or a short amber bar for the chapter in view. */}
                  <span
                    aria-hidden
                    className={cn(
                      "absolute left-0 h-5 w-[3px] rounded-full transition-all duration-300",
                      isActive ? "bg-glow" : "scale-y-0 bg-transparent",
                    )}
                  />
                  <span
                    aria-hidden
                    className={cn(
                      "w-12 shrink-0 text-center font-mono text-[0.75rem] tracking-[0.08em] tabular-nums",
                      isActive && "text-amber",
                    )}
                  >
                    {number}
                  </span>
                  <span
                    className={cn(
                      "pl-1 opacity-0 transition-opacity duration-200 group-focus-within/rail:opacity-100 group-hover/rail:opacity-100",
                      isActive && "font-semibold",
                    )}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          }

          return (
            <li key={item.id}>
              <Link
                href={item.href}
                prefetch={false}
                onClick={onNavigate}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "flex min-h-13 items-center gap-3 rounded-lg px-3 text-lg font-medium transition-colors",
                  isActive
                    ? "bg-accent-soft font-semibold text-accent"
                    : "text-muted hover:bg-sunken hover:text-fg",
                )}
              >
                {Icon && (
                  <Icon aria-hidden className="size-5" strokeWidth={isActive ? 2.1 : 1.75} />
                )}
                {item.label}
                <span aria-hidden className="ml-auto font-mono text-[0.8125rem] text-muted">
                  {number}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
