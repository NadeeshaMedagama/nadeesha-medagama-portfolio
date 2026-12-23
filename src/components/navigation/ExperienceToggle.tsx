"use client";

import { Box, Rows3 } from "lucide-react";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { EXPERIENCE_STORAGE_KEY } from "@/lib/theme";

/** The home-page section nearest the top of the screen, to keep the visitor's place across a layout change. */
function sectionInView(): HTMLElement | null {
  const sections = [...document.querySelectorAll<HTMLElement>("main section[id]")];
  let best: HTMLElement | null = null;
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= window.innerHeight * 0.4) best = section;
  }
  return best;
}

/**
 * Switches between the immersive 3D view and the standard page, and remembers
 * the choice. Both views show exactly the same content and links. Like the
 * theme toggle, both labels are rendered and CSS shows the right one, so the
 * server markup never disagrees with the client.
 */
export function ExperienceToggle({
  className,
  labelled = false,
}: {
  className?: string;
  /** Show the label next to the icon (the menu and the footer), not only to screen readers. */
  labelled?: boolean;
}) {
  // Only the home page has two views.
  const onHome = usePathname() === "/";
  if (!onHome) return null;

  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.experience === "immersive" ? "standard" : "immersive";
    const anchor = sectionInView();
    root.dataset.experience = next;
    try {
      localStorage.setItem(EXPERIENCE_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode). The view still switches for this visit.
    }
    // The layout changes height; keep the visitor on the section they were reading.
    requestAnimationFrame(() => anchor?.scrollIntoView({ block: "start", behavior: "instant" }));
  }

  const label = labelled ? "" : "sr-only";
  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg border border-rule bg-surface text-[0.9375rem] font-semibold text-fg transition-colors hover:border-accent hover:text-accent",
        labelled && "px-3.5",
        className,
      )}
    >
      <span className="when-immersive items-center gap-2">
        <Rows3 aria-hidden className="size-[18px]" />
        <span className={label}>Switch to standard view</span>
      </span>
      <span className="when-standard inline-flex items-center gap-2">
        <Box aria-hidden className="size-[18px]" />
        <span className={label}>Switch to immersive 3D view</span>
      </span>
    </button>
  );
}
