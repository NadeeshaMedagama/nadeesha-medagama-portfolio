"use client";

import { Moon, Sun } from "lucide-react";
import { cn } from "@/lib/cn";
import { THEME_STORAGE_KEY } from "@/lib/theme";

/**
 * Switches between the light (default) and dark themes and remembers the
 * choice. The icon and label for each state are both rendered and shown by CSS
 * from <html data-theme>, so the server markup never disagrees with the client.
 */
export function ThemeToggle({ className }: { className?: string }) {
  function toggle() {
    const root = document.documentElement;
    const next = root.dataset.theme === "dark" ? "light" : "dark";
    root.classList.add("theme-transition");
    root.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Storage can be unavailable (private mode). The theme still switches for this visit.
    }
    window.setTimeout(() => root.classList.remove("theme-transition"), 300);
  }

  return (
    <button
      type="button"
      onClick={toggle}
      className={cn(
        "inline-flex size-11 items-center justify-center rounded-lg border border-rule bg-surface text-fg transition-colors hover:border-accent hover:text-accent",
        className,
      )}
    >
      <span className="theme-when-light">
        <Moon aria-hidden className="size-[18px]" />
        <span className="sr-only">Switch to dark theme</span>
      </span>
      <span className="theme-when-dark">
        <Sun aria-hidden className="size-[18px]" />
        <span className="sr-only">Switch to light theme</span>
      </span>
    </button>
  );
}
